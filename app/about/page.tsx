export default function AboutPage() {
  return (
    <div className="mx-auto flex max-w-[680px] flex-col gap-4 px-4 py-12">
      <h1 className="text-h1 text-text">About CognitX</h1>
      <p className="text-body text-text-muted">
        CognitX is an academic HCI research application developed as an
        undergraduate laboratory project. It investigates how observable
        human-computer interaction can be compared with a predictive model of
        routine task execution: participants perform a simulated login task,
        and their measured performance is compared with a Keystroke-Level
        Model (KLM) prediction.
      </p>
      <p className="text-body text-text-muted">
        Its academic value lies in keeping three things distinct: what was
        observed, what the model predicts, and what a researcher may
        cautiously infer from the difference. CognitX measures interaction
        behavior and timing; it does not measure cognition or mental state.
      </p>
    </div>
  );
}