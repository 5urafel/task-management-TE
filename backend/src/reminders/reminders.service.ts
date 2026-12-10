import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { Model } from 'mongoose';
import { MailService } from '../mail/mail.service.js';
import { Task } from '../tasks/schemas/task.schema.js';
import type { UserDocument } from '../users/schemas/user.schema.js';
import { UsersService } from '../users/users.service.js';

const JOB_NAME = 'task-deadline-reminders';
export const REMINDER_WINDOW_MS = 24 * 60 * 60 * 1000; // "due within the next 24 hours"
// Mailtrap's free sandbox limits how many emails it accepts per second.
const SEND_GAP_MS = 1000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type RunStats = {
  due: number;
  sent: number;
  failed: number;
  skipped: number;
};

@Injectable()
export class RemindersService implements OnModuleInit {
  private readonly logger = new Logger(RemindersService.name);
  private running = false; // prevents two runs from overlapping inside this process

  constructor(
    @InjectModel(Task.name) private readonly taskModel: Model<Task>,
    private readonly users: UsersService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
    private readonly registry: SchedulerRegistry,
  ) {}

  onModuleInit() {
    if (this.config.get<string>('REMINDER_ENABLED') !== 'true') {
      this.logger.warn(
        'Reminder scheduler is DISABLED (REMINDER_ENABLED=false)',
      );
      return;
    }

    // Built here, not with @Cron(), because the expression comes from the environment.
    // An invalid expression throws now, so the app fails fast instead of silently never sending.
    const expression = this.config.getOrThrow<string>('REMINDER_CRON');
    const job = new CronJob(expression, () => {
      void this.runOnce();
    });
    this.registry.addCronJob(JOB_NAME, job);
    job.start();
    this.logger.log(`Reminder scheduler started (cron: "${expression}")`);

    // Catch-up run: if the server was asleep or restarting, don't wait for the next tick.
    void this.runOnce();
  }

  /** One scan. Safe to call at any time and from several servers at once. */
  async runOnce(): Promise<RunStats> {
    const stats: RunStats = { due: 0, sent: 0, failed: 0, skipped: 0 };
    if (this.running) {
      this.logger.warn('Previous run is still in progress, skipping this tick');
      return stats;
    }
    this.running = true;

    try {
      const start = new Date();
      const candidates = await this.taskModel
        .find({
          status: { $ne: 'completed' }, // skip completed
          deadline: {
            $gt: start,
            $lte: new Date(start.getTime() + REMINDER_WINDOW_MS),
          }, // skip overdue
          reminderSentAt: null, // one reminder per deadline (also matches a missing field)
        })
        .sort({ deadline: 1 })
        .lean();
      stats.due = candidates.length;

      const owners = new Map<string, UserDocument | null>(); // one lookup per user per run

      for (const candidate of candidates) {
        const ownerId = candidate.userId.toString();
        if (!owners.has(ownerId))
          owners.set(ownerId, await this.users.findById(ownerId));
        const owner = owners.get(ownerId);
        if (!owner) {
          stats.skipped++; // the account no longer exists
          continue;
        }

        // Re-evaluate the time for each task: a long run must not mail a task that just became overdue.
        const now = new Date();

        // STEP 1: CLAIM. The filter repeats every eligibility condition, so if anything changed since
        // the scan (completed, deadline edited, another server already claimed it) this matches
        // nothing, and exactly one caller can ever win.
        const claimed = await this.taskModel
          .findOneAndUpdate(
            {
              _id: candidate._id,
              status: { $ne: 'completed' },
              deadline: {
                $gt: now,
                $lte: new Date(now.getTime() + REMINDER_WINDOW_MS),
              },
              reminderSentAt: null,
            },
            { $set: { reminderSentAt: now } },
            { new: true },
          )
          .lean();
        if (!claimed) {
          stats.skipped++;
          continue;
        }

        // STEP 2: SEND, only because we won the claim.
        try {
          await this.mail.sendTaskReminder(
            owner.email,
            owner.name,
            claimed.title,
            claimed.deadline,
          );
          stats.sent++;
        } catch (err) {
          // STEP 3: on failure, release the claim so the next run retries.
          // Matching reminderSentAt === now makes sure we only undo OUR claim, never a newer state.
          await this.taskModel.updateOne(
            { _id: claimed._id, reminderSentAt: now },
            { $set: { reminderSentAt: null } },
          );
          stats.failed++;
          this.logger.error(
            `Reminder for task ${claimed._id.toString()} failed: ${(err as Error).message}`,
          );
        }

        await sleep(SEND_GAP_MS);
      }
    } catch (err) {
      this.logger.error(`Reminder run failed: ${(err as Error).message}`);
    } finally {
      this.running = false;
    }

    if (stats.due > 0) {
      this.logger.log(
        `Reminder run: ${stats.due} due, ${stats.sent} sent, ${stats.failed} failed, ${stats.skipped} skipped`,
      );
    } else {
      this.logger.debug('Reminder run: nothing due');
    }
    return stats;
  }
}
