export const pipelineSteps = [
  {
    step: "01",
    stage: "Stage 1",
    title: "Learn (Part A)",
    body: "Two-week online curriculum with expert-led lectures and hands-on coding sessions.",
  },
  {
    step: "02",
    stage: "Gate",
    title: "Qualify",
    body: "Merit-based technical assessment. Never guaranteed entry.",
  },
  {
    step: "03",
    stage: "Stage 2",
    title: "Build (Part B)",
    body: "2-month online research project with bi-weekly syncs & review gates.",
  },
  {
    step: "04",
    stage: "Verify",
    title: "Verify & Showcase",
    body: "Reproducibility check → Demo Day → Verified Credential.",
  },
] as const;

export const curriculumPhases = [
  {
    id: "phase-1",
    index: "01",
    title: "Foundations",
    modules: [
      {
        n: "01",
        title: "Quantum-computing essentials",
        detail: "Circuits, measurement, expectation values, gradients.",
      },
      {
        n: "02",
        title: "Classical ML essentials",
        detail: "Train/val/test discipline, metrics, baselines, overfitting.",
      },
      {
        n: "03",
        title: "Data encoding & quantum feature maps",
        detail: "Classical-to-quantum embeddings and model capacity.",
      },
    ],
  },
  {
    id: "phase-2",
    index: "02",
    title: "Architectures & Hardware Realism",
    modules: [
      {
        n: "04",
        title: "Variational quantum circuits / QNNs",
        detail: "Parameterized circuit expressivity and training.",
      },
      {
        n: "05",
        title: "Quantum kernels",
        detail: "Quantum kernel methods alongside classical kernels.",
      },
      {
        n: "06",
        title: "Optimization, trainability & barren plateaus",
        detail: "Gradient vanishing diagnostics before claiming results.",
      },
      {
        n: "07",
        title: "Noise, finite shots & hardware realism",
        detail: "Shot noise, device noise, and statevector vs. hardware gaps.",
      },
    ],
  },
  {
    id: "phase-3",
    index: "03",
    title: "Research Rigor & Transition",
    modules: [
      {
        n: "08",
        title: "Fair evaluation against classical baselines",
        detail: "Matched splits, tuned baselines, auditable comparisons.",
      },
      {
        n: "09",
        title: "Reading QML papers & responsible claims",
        detail: "Experiment reproduction and evidence-bounded claims.",
      },
      {
        n: "10",
        title: "Winternship preparation & project pitches",
        detail: "Research scoping and pitching for selection.",
      },
    ],
  },
] as const;

export const submissionGate = [
  {
    id: "repo",
    title: "Clean GitHub repo",
    detail: "Pinned environment, runnable entry point, clear README.",
  },
  {
    id: "baselines",
    title: "Fair classical baselines",
    detail: "Identical splits and properly tuned classical models.",
  },
  {
    id: "preprint",
    title: "arXiv-style preprint",
    detail: "Self-contained methods, results, and limitations.",
  },
  {
    id: "exemplification",
    title: "Contribution exemplification",
    detail: "Explicit per-member artifact attribution.",
  },
  {
    id: "repro",
    title: "Reproducibility docs",
    detail: "Seeds, shot budgets, noise configs, and figure scripts.",
  },
] as const;

export const credentialCards = [
  {
    index: "01",
    tag: "Winter School",
    title: "Certificate of Completion",
    body: "Awarded to all participants who complete the QuantumXAI Winter School program.",
  },
  {
    index: "02",
    tag: "Technical Audit",
    title: "Verified Contribution Record",
    body: "1–2 page audit detailing your code, experiments, and technical evaluation.",
  },
  {
    index: "03",
    tag: "Performance Based",
    title: "Earned Recommendation Letter",
    body: "Issued based on observed research execution and technical rigor—never automatic.",
  },
] as const;

export const passportTeammates = {
  a: {
    id: "a",
    label: "Teammate A",
    role: "Quantum methods and baselines",
    scope: "Feature maps · SVM baseline · Noise sweeps",
    items: [
      "Implemented 2 quantum feature maps & classical SVM baselines; ran noise-sensitivity sweeps.",
      "Logged shot budgets and regimes where quantum models underperformed the SVM.",
    ],
  },
  b: {
    id: "b",
    label: "Teammate B",
    role: "Experiment systems and write-up",
    scope: "Config pipeline · Repro docs · Demo Day",
    items: [
      "Built experiment config pipeline & reproducibility docs; co-authored methodology & presented Demo Day results.",
      "Maintained independent figure-regeneration scripts separate from Teammate A's model code.",
    ],
  },
} as const;

export const faqs = [
  {
    q: "Does completing the Winter School guarantee a Winternship slot?",
    a: "No. Participants of the QuantumXAI Winter School receive priority consideration, and selection is merit-based and project-specific.",
  },
  {
    q: "How are Demo Day awards judged?",
    a: "An independent technical jury scores reproducibility, classical baselines, and rigor—never popularity voting or organizer bias.",
  },
  {
    q: "Do all team members get the same Winternship record?",
    a: "No. Each participant receives an individualized Verified Contribution Record documenting their specific artifacts and technical evaluation.",
  },
] as const;
