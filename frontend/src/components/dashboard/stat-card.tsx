type Tone = "default" | "blue" | "green" | "red";

const TONES: Record<Tone, string> = {
  default: "border-gray-200 bg-white text-gray-900",
  blue: "border-blue-200 bg-blue-50 text-blue-800",
  green: "border-green-200 bg-green-50 text-green-800",
  red: "border-red-200 bg-red-50 text-red-700",
};

type Props = { label: string; value: number; tone?: Tone };

export function StatCard({ label, value, tone = "default" }: Props) {
  return (
    <div className={`rounded-xl border p-4 shadow-sm ${TONES[tone]}`}>
      <p className="text-sm opacity-80">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
    </div>
  );
}
