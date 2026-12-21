import React, { useState } from "react";
import { isTestingMode } from "../lib/testingMode";
import {
  Activity,
  Award,
  ChevronDown,
  Code2,
  Database,
  FileText,
  HardDrive,
  KeyRound,
  Loader2,
  MessageSquare,
  Server,
  ShieldCheck,
} from "lucide-react";
import TrialActivatedModal from "./TrialActivatedModal";
import { getAuthoritativePlanPrice, formatCurrencyAmount } from "../config/regionalPricing";
import {
  RevopsPipelineHero,
  type PartnerLogo,
  type PipelineNode,
  type QueryPreset,
} from "./ui/revops-pipeline-hero";

const SECURIQ_SOURCES: PipelineNode[] = [
  {
    id: "iam",
    name: "AWS IAM",
    role: "source",
    status: "IAM-01..03",
    category: "Root & Admin MFA",
    icon: <KeyRound className="h-4 w-4 text-amber-600" />,
  },
  {
    id: "s3",
    name: "Amazon S3",
    role: "source",
    status: "S3-01..02",
    category: "Public Access & SSE",
    icon: <HardDrive className="h-4 w-4 text-sky-600" />,
  },
  {
    id: "ec2",
    name: "Amazon EC2",
    role: "source",
    status: "EC2-01..02",
    category: "Open Ports & EBS",
    icon: <Server className="h-4 w-4 text-indigo-600" />,
  },
  {
    id: "rds",
    name: "Amazon RDS",
    role: "source",
    status: "RDS-01..02",
    category: "Public DB & Backups",
    icon: <Database className="h-4 w-4 text-emerald-600" />,
  },
  {
    id: "cloudtrail",
    name: "CloudTrail",
    role: "source",
    status: "LOG-01",
    category: "Multi-Region Logs",
    icon: <Activity className="h-4 w-4 text-rose-600" />,
  },
];

const SECURIQ_DESTINATIONS: PipelineNode[] = [
  {
    id: "score",
    name: "Securiq Score",
    role: "destination",
    status: "0-100 Grade",
    category: "Pre-Audit Posture",
    icon: <Award className="h-4 w-4 text-blue-600" />,
  },
  {
    id: "terraform",
    name: "Terraform & CLI",
    role: "destination",
    status: "HCL Snippets",
    category: "1-Click Verify Fix",
    icon: <Code2 className="h-4 w-4 text-violet-600" />,
  },
  {
    id: "slack",
    name: "Slack Alerts",
    role: "destination",
    status: "CRITICAL Only",
    category: "Regression Webhook",
    icon: <MessageSquare className="h-4 w-4 text-amber-600" />,
  },
  {
    id: "pdf",
    name: "Buyer PDF",
    role: "destination",
    status: "2-Page Summary",
    category: "trust.securiq.co",
    icon: <FileText className="h-4 w-4 text-emerald-600" />,
  },
];

const StatusBadge = ({ color }: { color: string }) => (
  <span className={`inline-block h-2 w-2 rounded-full ${color}`} aria-hidden="true" />
);

const SECURIQ_PRESETS: QueryPreset[] = [
  {
    id: "seed-top-10",
    label: "Seed Top 10: Critical Blockers",
    segments: [
      { text: "Scan " },
      { text: "enabled AWS regions", bold: true },
      { text: " for " },
      { text: "Critical Blockers", bold: true },
      { text: " (SOC 2 & CIS v7.1.0)" },
    ],
    activeSourceIds: ["iam", "s3", "ec2", "rds", "cloudtrail"],
    activeDestinationIds: ["score", "terraform", "slack", "pdf"],
    contacts: [
      {
        id: "iam-01",
        name: "IAM-01 Root MFA",
        company: "CC6.1",
        lastSeen: "CRITICAL",
        avatar: <StatusBadge color="bg-emerald-500" />,
      },
      {
        id: "s3-01",
        name: "S3-01 Public Block",
        company: "CC6.1",
        lastSeen: "FAIL",
        avatar: <StatusBadge color="bg-rose-500" />,
      },
      {
        id: "ec2-01",
        name: "EC2-01 Open Ports",
        company: "CC6.6",
        lastSeen: "FAIL",
        avatar: <StatusBadge color="bg-rose-500" />,
      },
      {
        id: "rds-01",
        name: "RDS-01 Private DB",
        company: "CC6.6",
        lastSeen: "PASS",
        dimmed: true,
        avatar: <StatusBadge color="bg-emerald-500" />,
      },
      {
        id: "log-01",
        name: "LOG-01 CloudTrail",
        company: "CC7.2",
        lastSeen: "PASS",
        dimmed: true,
        avatar: <StatusBadge color="bg-emerald-500" />,
      },
    ],
  },
  {
    id: "terraform-fixes",
    label: "Terraform HCL & Verify Fix",
    segments: [
      { text: "Generate " },
      { text: "Terraform HCL & CLI", bold: true },
      { text: " fixes and " },
      { text: "Verify Fix", bold: true },
      { text: " per resource ARN" },
    ],
    activeSourceIds: ["s3", "ec2", "rds"],
    activeDestinationIds: ["terraform", "score"],
    contacts: [
      {
        id: "tf-s3",
        name: "aws_s3_bucket_pab",
        company: "HCL",
        lastSeen: "Ready",
        avatar: <StatusBadge color="bg-violet-500" />,
      },
      {
        id: "tf-sg",
        name: "revoke-sg-ingress",
        company: "CLI",
        lastSeen: "Ready",
        avatar: <StatusBadge color="bg-sky-500" />,
      },
      {
        id: "tf-verify",
        name: "Verify Fix: PASS",
        company: "STS 900s",
        lastSeen: "+14 pts",
        avatar: <StatusBadge color="bg-emerald-500" />,
      },
      {
        id: "tf-ebs",
        name: "EC2-02 EBS Encrypt",
        company: "HCL",
        lastSeen: "Ready",
        dimmed: true,
        avatar: <StatusBadge color="bg-amber-500" />,
      },
      {
        id: "tf-rds",
        name: "RDS-02 Backups",
        company: "HCL",
        lastSeen: "Ready",
        dimmed: true,
        avatar: <StatusBadge color="bg-amber-500" />,
      },
    ],
  },
  {
    id: "buyer-report",
    label: "2-Page Buyer Security PDF",
    segments: [
      { text: "Export " },
      { text: "2-Page Security PDF", bold: true },
      { text: " & share " },
      { text: "trust.securiq.co", bold: true },
      { text: " with enterprise buyers" },
    ],
    activeSourceIds: ["iam", "s3", "ec2", "rds", "cloudtrail"],
    activeDestinationIds: ["score", "pdf"],
    contacts: [
      {
        id: "rep-score",
        name: "Score: 94 / 100",
        company: "Grade A",
        lastSeen: "Updated",
        avatar: <StatusBadge color="bg-emerald-500" />,
      },
      {
        id: "rep-soc2",
        name: "SOC 2 Mapped",
        company: "CC6 / CC7",
        lastSeen: "Ready",
        avatar: <StatusBadge color="bg-blue-500" />,
      },
      {
        id: "rep-cis",
        name: "CIS AWS v7.1.0",
        company: "Latest",
        lastSeen: "Aligned",
        avatar: <StatusBadge color="bg-indigo-500" />,
      },
      {
        id: "rep-pdf",
        name: "buyer-summary.pdf",
        company: "2 Pages",
        lastSeen: "Unbranded",
        dimmed: true,
        avatar: <StatusBadge color="bg-emerald-500" />,
      },
      {
        id: "rep-link",
        name: "trust.securiq.co/acme",
        company: "Live",
        lastSeen: "Shareable",
        dimmed: true,
        avatar: <StatusBadge color="bg-sky-500" />,
      },
    ],
  },
];

const SECURIQ_ALIGNMENT: PartnerLogo[] = [
  {
    id: "readonly",
    name: "Read-only AWS access",
    logo: (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide">
        <KeyRound className="h-4 w-4" />
        Read-only AWS access
      </span>
    ),
  },
  {
    id: "nostatickeys",
    name: "No static AWS access keys",
    logo: (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide">
        <ShieldCheck className="h-4 w-4" />
        No static AWS access keys
      </span>
    ),
  },
  {
    id: "soc2cis",
    name: "SOC 2 and CIS control mapping",
    logo: (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide">
        <Award className="h-4 w-4" />
        SOC 2 &amp; CIS v7.1.0 mapping
      </span>
    ),
  },
  {
    id: "terraform",
    name: "Terraform & AWS CLI",
    logo: (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide">
        <Code2 className="h-4 w-4" />
        Terraform HCL &amp; AWS CLI
      </span>
    ),
  },
];

export default function SecuriqPipelineHero({
  onOpenModal,
}: {
  onOpenModal: () => void;
}) {
  const isDev = isTestingMode();
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("seed");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [modalState, setModalState] = useState<{ open: boolean; planName: string; message?: string }>({
    open: false,
    planName: "Seed",
  });

  const seedUsd = getAuthoritativePlanPrice("seed", "USD", "monthly");
  const scaleUsd = getAuthoritativePlanPrice("scale", "USD", "monthly");
  const apiBase = (
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    (typeof window !== "undefined" && window.location.hostname === "testing-98349829348.securiq.co"
      ? "https://api-testing-98349829348.securiq.co"
      : "http://localhost:6002")
  ).replace(/\/$/, "");

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMsg("Please enter a valid work email address.");
      return;
    }
    if (plan !== "seed" && plan !== "scale") {
      setErrorMsg("Please select either Seed or Scale.");
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      const resp = await fetch(`${apiBase}/api/trials/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, plan, source: "hero" }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setErrorMsg(data.error || "Could not activate your trial. Please try again.");
        return;
      }
      setModalState({
        open: true,
        planName: data.planName || (plan === "scale" ? "Scale" : "Seed"),
        message: data.message,
      });
      setEmail("");
      setPlan("seed");
    } catch {
      setErrorMsg("Network error: could not reach the Securiq backend.");
    } finally {
      setSubmitting(false);
    }
  };

  const devCtaSlot = isDev ? (
    <div className="mx-auto w-full max-w-2xl px-2">
      <form
        onSubmit={handleActivate}
        className="mx-auto flex w-full flex-col items-stretch gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-sm transition-colors dark:border-slate-700/80 dark:bg-slate-900/90 sm:flex-row sm:items-center"
      >
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your work email"
          required
          className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-slate-900 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
        />
        <div className="relative shrink-0">
          <select
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            required
            aria-label="Select plan"
            className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-3.5 pr-9 text-sm font-medium text-slate-900 transition focus:border-slate-900 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:border-slate-400 sm:w-auto"
          >
            <option value="seed">
              Seed ({formatCurrencyAmount(seedUsd?.displayPerMonth ?? 149, "USD")}/mo)
            </option>
            <option value="scale">
              Scale ({formatCurrencyAmount(scaleUsd?.displayPerMonth ?? 399, "USD")}/mo)
            </option>
          </select>
          <ChevronDown
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
        >
          {submitting ? <Loader2 size={15} className="animate-spin" /> : null}
          <span>{submitting ? "Activating..." : "Start 7-Day Free Trial"}</span>
        </button>
      </form>
      {errorMsg && (
        <p className="mt-2 text-center text-xs font-medium text-rose-600 dark:text-rose-400">
          {errorMsg}
        </p>
      )}
    </div>
  ) : undefined;

  return (
    <div className="pt-16">
      <RevopsPipelineHero
        brandName="Securiq"
        headline="Know What's Wrong With Your AWS. Before Attackers Do."
        subtitle="Discover cloud misconfigurations, detect emerging security risks, and protect your AWS infrastructure with actionable security intelligence."
        ctaLabel={isDev ? "Get Started" : "Get early access"}
        ctaSlot={devCtaSlot}
        connectLabel="CloudFormation"
        syncLabel="Export"
        sources={SECURIQ_SOURCES}
        destinations={SECURIQ_DESTINATIONS}
        presets={SECURIQ_PRESETS}
        backedByLabel="Start with AWS. Monitor continuously. Fix with confidence. Built for 2–50 person engineering teams."
        partners={SECURIQ_ALIGNMENT}
        showNavbar={false}
        showPartnerStrip={true}
        animatePulses={true}
        onBookDemo={onOpenModal}
      />
      <TrialActivatedModal
        isOpen={modalState.open}
        onClose={() => setModalState((s) => ({ ...s, open: false }))}
        planName={modalState.planName}
        message={modalState.message}
      />
    </div>
  );
}
