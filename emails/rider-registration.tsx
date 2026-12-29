import { BaseEmail, DataBlock, MutedNote } from "./_components/base-email";

export function RiderRegistration({ email, submittedAt }: { email: string; submittedAt: string }) {
  return (
    <BaseEmail previewText="A new rider has verified their account."
      title="New verified rider" intro="A rider has joined MOVRR and verified their email address.">
      <DataBlock label="Email" value={email} />
      <DataBlock label="Verified" value={new Date(submittedAt).toUTCString()} />
      <MutedNote>Internal notification. Account verification does not grant marketing consent.</MutedNote>
    </BaseEmail>
  );
}
