import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type OtpPurpose = 'login' | 'reset';

@Schema({ timestamps: true })
export class Otp {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: String, enum: ['login', 'reset'], required: true })
  purpose: OtpPurpose;

  @Prop({ required: true })
  codeHash: string;

  @Prop({ type: Date, required: true })
  expiresAt: Date;

  @Prop({ default: 0 })
  attempts: number;

  @Prop({ type: Date, default: null })
  usedAt: Date | null;

  @Prop({ type: Date, required: true })
  lastSentAt: Date;
}

export type OtpDocument = HydratedDocument<Otp>;
export const OtpSchema = SchemaFactory.createForClass(Otp);

// One active code per user per purpose; a new code replaces the old one.
OtpSchema.index({ userId: 1, purpose: 1 }, { unique: true });
// MongoDB deletes the document automatically after expiresAt (cleanup).
OtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
