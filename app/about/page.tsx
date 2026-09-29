export default function AboutPage() {
  return (
    <div className="mx-auto flex max-w-[680px] flex-col gap-4 px-4 py-12">
      <h1 className="text-h1 text-text">About CognitX</h1>
      <p className="text-body text-text-muted">
        CognitX is an undergraduate HCI laboratory project studying
        cognitive task decomposition and Keystroke-Level Model performance
        prediction. It is developed as a portfolio-grade, scientifically
        defensible experimentation platform — see the{" "}
        <a href="/methodology" className="text-navy underline">
          methodology page
        </a>{" "}
        for the full research design and the project README for
        implementation status.
      </p>
      <p className="text-meta text-text-faint">
        Source: GitHub link placeholder — add once the repository is
        published.
      </p>
    </div>
  );
}
