import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const failures = [];

function projectPath(path) {
  return join(root, path);
}

function read(path) {
  return readFileSync(projectPath(path), "utf8");
}

function assert(condition, message) {
  if (!condition) failures.push(message);
}

function assertFile(path) {
  assert(existsSync(projectPath(path)), `${path} is missing.`);
}

[
  "_config.yml",
  ".nojekyll",
  "index.html",
  "styles.css",
  "styles.min.css",
  "app.js",
  "app.min.js",
  "package.json",
  "data/sample-data.js",
  "site.webmanifest",
  "assets/favicon.svg",
  "assets/pursuitdesk-mark.svg",
  "assets/pursuitdesk-logo-3d.svg",
  "docs/PRODUCT_SPEC.md",
  "docs/DATA_MODEL.md",
  "docs/BUILD_BACKLOG.md",
  "docs/ROADMAP.md"
].forEach(assertFile);

assert(!existsSync(projectPath("sample-data.js")), "Root sample-data.js should not exist; the app loads data/sample-data.js.");

const pagesConfig = read("_config.yml");
const index = read("index.html");
const css = read("styles.css");
const cssMin = read("styles.min.css");
const app = read("app.js");
const appMin = read("app.min.js");
const pkg = JSON.parse(read("package.json"));
const seedScript = read("data/sample-data.js");
const manifest = JSON.parse(read("site.webmanifest"));

try {
  new Function(app);
} catch (error) {
  failures.push(`app.js has a syntax error: ${error.message}`);
}

try {
  new Function(appMin);
} catch (error) {
  failures.push(`app.min.js has a syntax error: ${error.message}`);
}

try {
  new Function(seedScript);
} catch (error) {
  failures.push(`data/sample-data.js has a syntax error: ${error.message}`);
}

const context = { window: {} };
try {
  runInNewContext(seedScript, context, { filename: "data/sample-data.js" });
} catch (error) {
  failures.push(`data/sample-data.js cannot initialize SEED_DATA: ${error.message}`);
}

const seed = context.window.SEED_DATA;

assert(index.includes("<title>PursuitDesk</title>"), "index.html has the wrong title.");
assert(index.includes('<div id="app"></div>'), "index.html is missing the app mount.");
assert(index.includes("styles.min.css?v=1149.1"), "index.html is missing the v1149.1 minified CSS cache token.");
assert(index.includes("pilot/pages-demo.js"), "index.html is missing its public demo data adapter.");
assert(index.includes("pilot/connected.css"), "index.html is missing the shared workspace stylesheet.");
assert(index.includes('src="app.js'), "index.html is missing the shared workspace app.");
assert(index.includes("assets/pursuitdesk-mark.svg?v=1149.1"), "index.html is missing the v1149.1 icon cache token.");
assert(!/\son[a-z]+\s*=/i.test(index), "index.html contains an inline event handler.");
assert(!/(?:src|href)\s*=\s*["'][^"']*https?:\/\//i.test(index), "index.html should not require remote assets.");
assert(!/url\(\s*["']?https?:\/\//i.test(css), "styles.css should not require remote assets.");

assert(manifest.name === "PursuitDesk", "site.webmanifest has the wrong app name.");
assert(manifest.short_name === "PursuitDesk", "site.webmanifest has the wrong short name.");
assert(pkg.version === "11.4.9", "package.json has the wrong release version.");

assert(app.includes('const BRAND_NAME = "PursuitDesk";'), "app.js has the wrong brand name.");
assert(app.includes('const BUILD_VERSION = "v1149";'), "app.js has the wrong build version.");
assert(app.includes('const BUILD_LABEL = "First Pilot Expansion Rollout Reuse Market Pilot Operating Outcome Accountability Ledger";'), "app.js has the wrong build label.");
assert(app.includes('assets/pursuitdesk-mark.svg?v=1149.1'), "app.js is missing the v1149.1 brand mark cache token.");
assert(app.includes('assets/pursuitdesk-logo-3d.svg?v=1149.1'), "app.js is missing the v1149.1 3D logo cache token.");
assert(appMin.includes("v1149"), "app.min.js is missing the v1149 build marker.");
assert(appMin.includes("First Pilot Expansion Rollout Reuse Market Pilot Operating Outcome Accountability Ledger"), "app.min.js is missing the v1149 build label.");
assert(appMin.includes("copy-command-first-pilot-expansion-rollout-reuse-market-pilot-operating-outcome-accountability-ledger"), "app.min.js is missing the v1149 copy action.");
assert(appMin.includes("v1149 operating outcome accountability ledger"), "app.min.js is missing the v1149 current Build Phase track.");
assert(appMin.includes("v1150") && appMin.includes("v1151") && appMin.includes("v1152"), "app.min.js is missing the v1150-v1151-v1152 next queue.");
assert(cssMin.includes("command-pilot-runway-stage"), "styles.min.css is missing the pilot runway stage class.");
assert(cssMin.includes(".command-pilot-runway-stage-strip>button"), "styles.min.css is missing the compact runway strip action layout.");
[
  "app.js",
  "styles.css",
  "*.log",
  "docs/",
  "scripts/",
  "source-excels/",
  "RECOVERY_NOTES.md"
].forEach((entry) => {
  assert(pagesConfig.includes(entry), `_config.yml should exclude ${entry} from GitHub Pages.`);
});
assert(app.includes("RECOVERY_BASELINE_SHA"), "app.js is missing the recovery baseline guard.");
assert(app.includes('const STORE_KEY = "pursuitDesk:data:v1";'), "app.js is missing the PursuitDesk storage key.");
assert(app.includes("localStorage"), "app.js should persist prototype state locally.");
assert(app.includes("navigator.clipboard"), "app.js is missing copy support.");
assert(app.includes("function decodeCopyPayload"), "app.js is missing the bounded encoded-copy payload decoder.");
assert(app.includes("function renderLogin"), "app.js is missing login rendering.");
assert(app.includes("function renderShell"), "app.js is missing shell rendering.");
assert(app.includes("function scheduleViewRender"), "app.js is missing deferred navigation rendering.");
assert(app.includes("openView(button.dataset.view, { deferRender: true })"), "Side rail navigation should defer heavy renders after clicks.");
assert(app.includes("function renderCommandCenterPage"), "app.js is missing Command Center rendering.");
assert(app.includes("function renderPursuitAdvisorPage"), "app.js is missing Pursuit Advisor rendering.");
assert(app.includes("function renderPursuitAutopilotPage"), "app.js is missing Pursuit Autopilot rendering.");
assert(app.includes("function renderRoomFocusStrip"), "app.js is missing the shared room focus strip renderer.");
assert(app.includes('renderRoomFocusStrip(model.focusStrip, "autopilot-focus-strip"'), "Autopilot should render through the shared room focus strip.");
assert(app.includes('renderRoomFocusStrip(report.focusStrip, "report-focus-strip"'), "Reports should render through the shared room focus strip.");
assert(app.includes("function renderPursuitTimeMachinePage"), "app.js is missing Pursuit Time Machine rendering.");
assert(app.includes("function renderPursuitWinLabPage"), "app.js is missing Pursuit Win Lab rendering.");
assert(app.includes("function renderPursuitDecisionTwinPage"), "app.js is missing Pursuit Decision Twin rendering.");
assert(app.includes("renderCommandSerenityCompass"), "app.js is missing the Serenity Handrail render path.");
assert(app.includes("renderCommandContinuityGuard"), "app.js is missing the Continuity Guard render path.");
assert(app.includes("renderCommandWorldDemoScript"), "app.js is missing the World Demo Script render path.");
assert(app.includes("renderCommandPilotClosePacket"), "app.js is missing the Pilot Close Packet render path.");
assert(app.includes("renderCommandPilotLaunchBoard"), "app.js is missing the Pilot Launch Board render path.");
assert(app.includes("renderCommandPilotStoryFold"), "app.js is missing the Pilot Story Fold render path.");
assert(app.includes("renderCommandLearningLoopBoard"), "app.js is missing the Learning Loop Board render path.");
assert(app.includes("renderCommandOutcomeFeedbackEngine"), "app.js is missing the Outcome Feedback Engine render path.");
assert(app.includes("renderCommandAdaptivePolicySimulator"), "app.js is missing the Adaptive Policy Simulator render path.");
assert(app.includes("renderCommandTenantLearningFirewall"), "app.js is missing the Tenant Learning Firewall render path.");
assert(app.includes("renderCommandFederatedPatternTrustLedger"), "app.js is missing the Federated Pattern Trust Ledger render path.");
assert(app.includes("renderCommandNetworkInfluenceShadowReplay"), "app.js is missing the Network Influence Shadow Replay render path.");
assert(app.includes("renderCommandTenantInfluenceActivationSwitchboard"), "app.js is missing the Tenant Influence Activation Switchboard render path.");
assert(app.includes("renderCommandActivationOutcomeLearner"), "app.js is missing the Activation Outcome Learner render path.");
assert(app.includes("renderCommandNetworkBenefitRouter"), "app.js is missing the Network Benefit Router render path.");
assert(app.includes("renderCommandNetworkReciprocityLedger"), "app.js is missing the Network Reciprocity Ledger render path.");
assert(app.includes("renderCommandNetworkLearningDividendAllocator"), "app.js is missing the Network Learning Dividend Allocator render path.");
assert(app.includes("renderCommandNetworkOutcomeDividendVerifier"), "app.js is missing the Network Outcome Dividend Verifier render path.");
assert(app.includes("renderCommandNetworkReinforcementPolicyGovernor"), "app.js is missing the Network Reinforcement Policy Governor render path.");
assert(app.includes("renderCommandNetworkReinforcementDriftSentinel"), "app.js is missing the Network Reinforcement Drift Sentinel render path.");
assert(app.includes("renderCommandNetworkRetuneExperimentOrchestrator"), "app.js is missing the Network Retune Experiment Orchestrator render path.");
assert(app.includes("renderCommandNetworkRetuneOutcomeLearner"), "app.js is missing the Network Retune Outcome Learner render path.");
assert(app.includes("renderCommandNetworkLearningSafetyCouncil"), "app.js is missing the Network Learning Safety Council render path.");
assert(app.includes("renderCommandNetworkLearningLicenseGate"), "app.js is missing the Network Learning License Gate render path.");
assert(app.includes("renderCommandNetworkLearningRoyaltyLedger"), "app.js is missing the Network Learning Royalty Ledger render path.");
assert(app.includes("renderCommandNetworkLearningSettlementConsole"), "app.js is missing the Network Learning Settlement Console render path.");
assert(app.includes("renderCommandNetworkLearningClearinghouse"), "app.js is missing the Network Learning Clearinghouse render path.");
assert(app.includes("renderCommandNetworkLearningTrustMarket"), "app.js is missing the Network Learning Trust Market render path.");
assert(app.includes("renderCommandNetworkLearningDemandRouter"), "app.js is missing the Network Learning Demand Router render path.");
assert(app.includes("renderCommandNetworkOutcomeExchange"), "app.js is missing the Network Outcome Exchange render path.");
assert(app.includes("renderCommandNetworkValueGovernor"), "app.js is missing the Network Value Governor render path.");
assert(app.includes("renderCommandNetworkValueAuditTrail"), "app.js is missing the Network Value Audit Trail render path.");
assert(app.includes("renderCommandNetworkValueReviewBoard"), "app.js is missing the Network Value Review Board render path.");
assert(app.includes("renderCommandNetworkDecisionReleaseGate"), "app.js is missing the Network Decision Release Gate render path.");
assert(app.includes("renderCommandNetworkReleaseOutcomeMonitor"), "app.js is missing the Network Release Outcome Monitor render path.");
assert(app.includes("renderCommandNetworkOutcomeLearningGovernor"), "app.js is missing the Network Outcome Learning Governor render path.");
assert(app.includes("renderCommandClosedLoopLearningControlRoom"), "app.js is missing the Closed-Loop Learning Control Room render path.");
assert(app.includes("renderCommandLearningFlywheelEvidenceBoard"), "app.js is missing the Learning Flywheel Evidence Board render path.");
assert(app.includes("renderCommandSerenityExperimentPrioritizer"), "app.js is missing the Serenity Experiment Prioritizer render path.");
assert(app.includes("renderCommandGlobalLaunchSerenityConsole"), "app.js is missing the Global Launch Serenity Console render path.");
assert(app.includes("renderCommandLearningNetworkFold"), "app.js is missing the Serenity Network Fold render path.");
assert(app.includes("buildBuildLaunchRoadmap"), "app.js is missing the Build Phase Launch Roadmap model.");
assert(app.includes("renderBuildLaunchRoadmap"), "app.js is missing the Build Phase Launch Roadmap render path.");
assert(app.includes("renderBuildLaunchRoadmap(tracker)"), "Build Phase page is missing the Launch Roadmap section.");
assert(app.includes('href: "#build-phase"'), "Admin Tools is missing the Build Phase hash fallback.");
assert(app.includes("function isAdminUser"), "app.js is missing the safe admin role helper.");
assert(app.includes('String(user?.role || "").trim().toLowerCase() === "admin"'), "app.js should normalize admin role checks.");
assert(app.includes("function routeViewForUser"), "app.js is missing the route access guard.");
assert(app.includes("function hydrateRouteView"), "app.js is missing route hydration after session refresh.");
assert(app.includes("const routeView = routeViewForUser(window.location.hash, initialUser);"), "Initial session load should honor #build-phase.");
assert(app.includes("const routeView = routeViewForUser(window.location.hash, state.user);"), "Login should honor #build-phase after authentication.");
assert(app.includes("if (routeView) openView(routeView, { syncRoute: false });"), "Hashchange should re-apply the current route without renderShell hydration.");
assert(app.includes("if (action === \"open-build-phase\")"), "Build badge is missing its Build Phase click action.");
assert(app.includes("v514 build phase route repair"), "Build Phase route repair history is missing.");
assert(app.includes("Handoff Reuse Outcome Watch"), "Handoff reuse outcome watch release label is missing.");
assert(app.includes("Acceptance Release Audit Room"), "Acceptance release audit room release label is missing.");
assert(app.includes("Acceptance Release Receipt"), "Acceptance release receipt release label is missing.");
assert(app.includes("Market Handoff Acceptance Passport"), "Market handoff acceptance passport release label is missing.");
assert(app.includes("Launch Acceptance Recovery Board"), "Launch acceptance recovery board release label is missing.");
assert(app.includes("Reuse Approval Lane"), "Reuse approval lane release label is missing.");
assert(app.includes("Acceptance Repair Desk"), "Acceptance repair desk release label is missing.");
assert(app.includes("Response Repair Queue"), "Response repair queue release label is missing.");
assert(app.includes("Rollback Learning Reuse Receipt"), "Rollback learning reuse receipt release label is missing.");
assert(app.includes("Handoff Response Watch"), "Handoff response watch release label is missing.");
assert(app.includes("Rollback Outcome Receipt"), "Rollback outcome receipt release label is missing.");
assert(app.includes("Management Receiver Rehearsal"), "Management receiver rehearsal release label is missing.");
assert(app.includes("Retrieval Evidence Handoff"), "Retrieval evidence handoff release label is missing.");
assert(app.includes("Activation Rollback Drill"), "Activation rollback drill release label is missing.");
assert(app.includes("Outcome Evidence Pack"), "Outcome evidence pack release label is missing.");
assert(app.includes("Archive Retrieval Drill"), "Archive retrieval drill release label is missing.");
assert(app.includes("Market Reuse Activation Receipt"), "Market reuse activation receipt release label is missing.");
assert(app.includes("Next-Market Outcome Watch"), "Next-market outcome watch release label is missing.");
assert(app.includes("Closeout Archive"), "Closeout Archive release label is missing.");
assert(app.includes("Market Learning Reuse Gate"), "Market learning reuse gate release label is missing.");
assert(app.includes("Next-Market Action Receipt"), "Next-market action receipt release label is missing.");
assert(app.includes("Approval Closeout Receipt"), "Approval closeout receipt release label is missing.");
assert(app.includes("Approval Outcome Monitor"), "Approval outcome monitor release label is missing.");
assert(app.includes("Market Response Learning Receipt"), "Market response learning release label is missing.");
assert(app.includes("function buildGithubRepoOpeningPacketModel"), "Build Phase is missing the GitHub repo opening packet model.");
assert(app.includes("function renderPrivateRepoHandoffEmailPack"), "Build Phase is missing the private repo handoff email renderer.");
assert(app.includes("function renderReviewerDecisionEmailPack"), "Build Phase is missing the reviewer decision email renderer.");

const buildPhaseStart = app.indexOf("function renderBuildPhaseArtifactSections");
const buildPhaseEnd = app.indexOf("function renderCommandTodayMission", buildPhaseStart);
assert(buildPhaseStart >= 0, "Build Phase artifact section renderer is missing.");
assert(buildPhaseEnd > buildPhaseStart, "Build Phase artifact section scan boundary is missing.");

if (buildPhaseStart >= 0 && buildPhaseEnd > buildPhaseStart) {
  const buildPhaseBlock = app.slice(buildPhaseStart, buildPhaseEnd);
  const buildCalls = [...buildPhaseBlock.matchAll(/\b(build[A-Za-z0-9_]+Model)\s*\(/g)].map((match) => match[1]);
  const buildDefinitions = new Set([...app.matchAll(/\bfunction\s+(build[A-Za-z0-9_]+Model)\s*\(/g)].map((match) => match[1]));
  const missingBuildFunctions = [...new Set(buildCalls.filter((name) => !buildDefinitions.has(name)))];
  assert(!missingBuildFunctions.length, `Build Phase has missing model builders: ${missingBuildFunctions.join(", ")}`);

  const renderCalls = [...buildPhaseBlock.matchAll(/\b(render[A-Za-z0-9_]+)\s*\(/g)]
    .map((match) => match[1])
    .filter((name) => name !== "renderBuildPhaseArtifactSections");
  const renderDefinitions = new Set([...app.matchAll(/\bfunction\s+(render[A-Za-z0-9_]+)\s*\(/g)].map((match) => match[1]));
  const missingRenderFunctions = [...new Set(renderCalls.filter((name) => !renderDefinitions.has(name)))];
  assert(!missingRenderFunctions.length, `Build Phase has missing renderers: ${missingRenderFunctions.join(", ")}`);
}
assert(app.includes("renderCommandLaunchEvidencePacketPreview"), "app.js is missing the top-level Governance Launch Evidence Packet preview.");
assert(app.includes("renderCommandGovernanceReviewerConsolePreview(model, autopilot)"), "Command Center is missing the Governance Reviewer Console preview.");
assert(app.includes("renderCommandGovernanceReviewerConsolePreview"), "app.js is missing the top-level Governance Reviewer Console preview.");
assert(app.includes("renderCommandGovernanceLaunchGateScorePreview(model, autopilot)"), "Command Center is missing the Governance Launch Gate Score preview.");
assert(app.includes("renderCommandGovernanceLaunchGateScorePreview"), "app.js is missing the top-level Governance Launch Gate Score preview.");
assert(app.includes("renderCommandGovernancePilotHandoffBoardPreview(model, autopilot)"), "Command Center is missing the Governance Pilot Handoff Board preview.");
assert(app.includes("renderCommandGovernancePilotHandoffBoardPreview"), "app.js is missing the top-level Governance Pilot Handoff Board preview.");
assert(app.includes("renderCommandGovernanceLaunchRehearsalRoomPreview(model, autopilot)"), "Command Center is missing the Governance Launch Rehearsal Room preview.");
assert(app.includes("renderCommandGovernanceLaunchRehearsalRoomPreview"), "app.js is missing the top-level Governance Launch Rehearsal Room preview.");
assert(app.includes("renderCommandGovernanceFirstPilotReadinessRoomPreview(model, autopilot)"), "Command Center is missing the Governance First Pilot Readiness Room preview.");
assert(app.includes("renderCommandGovernanceFirstPilotReadinessRoomPreview"), "app.js is missing the top-level Governance First Pilot Readiness Room preview.");
assert(app.includes("renderCommandGovernancePilotAcceptanceReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Pilot Acceptance Receipt preview.");
assert(app.includes("renderCommandGovernancePilotAcceptanceReceiptPreview"), "app.js is missing the top-level Governance Pilot Acceptance Receipt preview.");
assert(app.includes("renderCommandGovernanceLaunchProofBoardPreview(model, autopilot)"), "Command Center is missing the Governance Launch Proof Board preview.");
assert(app.includes("renderCommandGovernanceLaunchProofBoardPreview"), "app.js is missing the top-level Governance Launch Proof Board preview.");
assert(app.includes("renderCommandGovernanceFirstPilotOperatingRhythmPreview(model, autopilot)"), "Command Center is missing the Governance First Pilot Operating Rhythm preview.");
assert(app.includes("renderCommandGovernanceFirstPilotOperatingRhythmPreview"), "app.js is missing the top-level Governance First Pilot Operating Rhythm preview.");
assert(app.includes("renderCommandGovernancePilotSponsorUpdatePreview(model, autopilot)"), "Command Center is missing the Governance Pilot Sponsor Update preview.");
assert(app.includes("renderCommandGovernancePilotSponsorUpdatePreview"), "app.js is missing the top-level Governance Pilot Sponsor Update preview.");
assert(app.includes("renderCommandGovernanceLaunchSupportDeskPreview(model, autopilot)"), "Command Center is missing the Governance Launch Support Desk preview.");
assert(app.includes("renderCommandGovernanceLaunchSupportDeskPreview"), "app.js is missing the top-level Governance Launch Support Desk preview.");
assert(app.includes("renderCommandGovernancePilotOutcomeLedgerPreview(model, autopilot)"), "Command Center is missing the Governance Pilot Outcome Ledger preview.");
assert(app.includes("renderCommandGovernancePilotOutcomeLedgerPreview"), "app.js is missing the top-level Governance Pilot Outcome Ledger preview.");
assert(app.includes("renderCommandGovernanceSponsorDecisionReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Sponsor Decision Receipt preview.");
assert(app.includes("renderCommandGovernanceSponsorDecisionReceiptPreview"), "app.js is missing the top-level Governance Sponsor Decision Receipt preview.");
assert(app.includes("renderCommandGovernancePilotSupportCloseoutPreview(model, autopilot)"), "Command Center is missing the Governance Pilot Support Closeout preview.");
assert(app.includes("renderCommandGovernancePilotSupportCloseoutPreview"), "app.js is missing the top-level Governance Pilot Support Closeout preview.");
assert(app.includes("renderCommandGovernancePilotLearningReleasePreview(model, autopilot)"), "Command Center is missing the Governance Pilot Learning Release preview.");
assert(app.includes("renderCommandGovernancePilotLearningReleasePreview"), "app.js is missing the top-level Governance Pilot Learning Release preview.");
assert(app.includes("renderCommandGovernanceSponsorExpansionGatePreview(model, autopilot)"), "Command Center is missing the Governance Sponsor Expansion Gate preview.");
assert(app.includes("renderCommandGovernanceSponsorExpansionGatePreview"), "app.js is missing the top-level Governance Sponsor Expansion Gate preview.");
assert(app.includes("renderCommandGovernanceLaunchExpansionReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Launch Expansion Receipt preview.");
assert(app.includes("renderCommandGovernanceLaunchExpansionReceiptPreview"), "app.js is missing the top-level Governance Launch Expansion Receipt preview.");
assert(app.includes("renderCommandGovernanceScaledRolloutBoardPreview(model, autopilot)"), "Command Center is missing the Governance Scaled Rollout Board preview.");
assert(app.includes("renderCommandGovernanceScaledRolloutBoardPreview"), "app.js is missing the top-level Governance Scaled Rollout Board preview.");
assert(app.includes("renderCommandGovernanceExpansionSupportDeskPreview(model, autopilot)"), "Command Center is missing the Governance Expansion Support Desk preview.");
assert(app.includes("renderCommandGovernanceExpansionSupportDeskPreview"), "app.js is missing the top-level Governance Expansion Support Desk preview.");
assert(app.includes("renderCommandGovernanceScaledRolloutProofBoardPreview(model, autopilot)"), "Command Center is missing the Governance Scaled Rollout Proof Board preview.");
assert(app.includes("renderCommandGovernanceScaledRolloutProofBoardPreview"), "app.js is missing the top-level Governance Scaled Rollout Proof Board preview.");
assert(app.includes("renderCommandGovernanceRolloutSponsorUpdatePreview(model, autopilot)"), "Command Center is missing the Governance Rollout Sponsor Update preview.");
assert(app.includes("renderCommandGovernanceRolloutSponsorUpdatePreview"), "app.js is missing the top-level Governance Rollout Sponsor Update preview.");
assert(app.includes("renderCommandGovernanceRolloutOutcomeLedgerPreview(model, autopilot)"), "Command Center is missing the Governance Rollout Outcome Ledger preview.");
assert(app.includes("renderCommandGovernanceRolloutOutcomeLedgerPreview"), "app.js is missing the top-level Governance Rollout Outcome Ledger preview.");
assert(app.includes("renderCommandGovernanceRolloutLearningReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Rollout Learning Receipt preview.");
assert(app.includes("renderCommandGovernanceRolloutLearningReceiptPreview"), "app.js is missing the top-level Governance Rollout Learning Receipt preview.");
assert(app.includes("renderCommandGovernanceRolloutSponsorDecisionReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Rollout Sponsor Decision Receipt preview.");
assert(app.includes("renderCommandGovernanceRolloutSponsorDecisionReceiptPreview"), "app.js is missing the top-level Governance Rollout Sponsor Decision Receipt preview.");
assert(app.includes("renderCommandGovernanceRolloutReuseGatePreview(model, autopilot)"), "Command Center is missing the Governance Rollout Reuse Gate preview.");
assert(app.includes("renderCommandGovernanceRolloutReuseGatePreview"), "app.js is missing the top-level Governance Rollout Reuse Gate preview.");
assert(app.includes("renderCommandGovernanceRolloutLearningReviewRoomPreview(model, autopilot)"), "Command Center is missing the Governance Rollout Learning Review Room preview.");
assert(app.includes("renderCommandGovernanceRolloutLearningReviewRoomPreview"), "app.js is missing the top-level Governance Rollout Learning Review Room preview.");
assert(app.includes("renderCommandGovernanceRolloutDecisionAuditPackPreview(model, autopilot)"), "Command Center is missing the Governance Rollout Decision Audit Pack preview.");
assert(app.includes("renderCommandGovernanceRolloutDecisionAuditPackPreview"), "app.js is missing the top-level Governance Rollout Decision Audit Pack preview.");
assert(app.includes("renderCommandGovernanceRolloutReuseActivationReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Rollout Reuse Activation Receipt preview.");
assert(app.includes("renderCommandGovernanceRolloutReuseActivationReceiptPreview"), "app.js is missing the top-level Governance Rollout Reuse Activation Receipt preview.");
assert(app.includes("renderCommandGovernanceRolloutActivationOutcomeWatchPreview(model, autopilot)"), "Command Center is missing the Governance Rollout Activation Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceRolloutActivationOutcomeWatchPreview"), "app.js is missing the top-level Governance Rollout Activation Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceRolloutAuditCloseoutReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Rollout Audit Closeout Receipt preview.");
assert(app.includes("renderCommandGovernanceRolloutAuditCloseoutReceiptPreview"), "app.js is missing the top-level Governance Rollout Audit Closeout Receipt preview.");
assert(app.includes("renderCommandGovernanceRolloutLaunchReadinessSealPreview(model, autopilot)"), "Command Center is missing the Governance Rollout Launch Readiness Seal preview.");
assert(app.includes("renderCommandGovernanceRolloutLaunchReadinessSealPreview"), "app.js is missing the top-level Governance Rollout Launch Readiness Seal preview.");
assert(app.includes("renderCommandGovernanceFirstPilotProofBridgePreview(model, autopilot)"), "Command Center is missing the Governance First Pilot Proof Bridge preview.");
assert(app.includes("renderCommandGovernanceFirstPilotProofBridgePreview"), "app.js is missing the top-level Governance First Pilot Proof Bridge preview.");
assert(app.includes("renderCommandGovernanceFirstPilotCommandRoomPreview(model, autopilot)"), "Command Center is missing the Governance First Pilot Command Room preview.");
assert(app.includes("renderCommandGovernanceFirstPilotCommandRoomPreview"), "app.js is missing the top-level Governance First Pilot Command Room preview.");
assert(app.includes("renderCommandGovernanceFirstPilotOutcomeWatchPreview(model, autopilot)"), "Command Center is missing the Governance First Pilot Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceFirstPilotOutcomeWatchPreview"), "app.js is missing the top-level Governance First Pilot Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceFirstPilotSupportReceiptPreview(model, autopilot)"), "Command Center is missing the Governance First Pilot Support Receipt preview.");
assert(app.includes("renderCommandGovernanceFirstPilotSupportReceiptPreview"), "app.js is missing the top-level Governance First Pilot Support Receipt preview.");
assert(app.includes("renderCommandGovernanceFirstPilotLearningRoomPreview(model, autopilot)"), "Command Center is missing the Governance First Pilot Learning Room preview.");
assert(app.includes("renderCommandGovernanceFirstPilotLearningRoomPreview"), "app.js is missing the top-level Governance First Pilot Learning Room preview.");
assert(app.includes("renderCommandGovernanceFirstPilotExpansionDecisionPreview(model, autopilot)"), "Command Center is missing the Governance First Pilot Expansion Decision preview.");
assert(app.includes("renderCommandGovernanceFirstPilotExpansionDecisionPreview"), "app.js is missing the top-level Governance First Pilot Expansion Decision preview.");
assert(app.includes("renderCommandGovernanceSecondPilotReadinessPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Readiness preview.");
assert(app.includes("renderCommandGovernanceSecondPilotReadinessPreview"), "app.js is missing the top-level Governance Second Pilot Readiness preview.");
assert(app.includes("renderCommandGovernanceSecondPilotLaunchRoomPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Launch Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotLaunchRoomPreview"), "app.js is missing the top-level Governance Second Pilot Launch Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotOutcomeWatchPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotOutcomeWatchPreview"), "app.js is missing the top-level Governance Second Pilot Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotSupportReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Support Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotSupportReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Support Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotLearningRoomPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Learning Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotLearningRoomPreview"), "app.js is missing the top-level Governance Second Pilot Learning Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionGatePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionGatePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotDecisionAuditPackPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Decision Audit Pack preview.");
assert(app.includes("renderCommandGovernanceSecondPilotDecisionAuditPackPreview"), "app.js is missing the top-level Governance Second Pilot Decision Audit Pack preview.");
assert(app.includes("renderCommandGovernanceSecondPilotReuseActivationPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Reuse Activation preview.");
assert(app.includes("renderCommandGovernanceSecondPilotReuseActivationPreview"), "app.js is missing the top-level Governance Second Pilot Reuse Activation preview.");
assert(app.includes("renderCommandGovernanceSecondPilotActivationOutcomeWatchPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Activation Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotActivationOutcomeWatchPreview"), "app.js is missing the top-level Governance Second Pilot Activation Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotAuditCloseoutReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Audit Closeout Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotAuditCloseoutReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Audit Closeout Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotLaunchReadinessSealPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Launch Readiness Seal preview.");
assert(app.includes("renderCommandGovernanceSecondPilotLaunchReadinessSealPreview"), "app.js is missing the top-level Governance Second Pilot Launch Readiness Seal preview.");
assert(app.includes("renderCommandGovernanceSecondPilotSupportReadinessCloseoutPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Support Readiness Closeout preview.");
assert(app.includes("renderCommandGovernanceSecondPilotSupportReadinessCloseoutPreview"), "app.js is missing the top-level Governance Second Pilot Support Readiness Closeout preview.");
assert(app.includes("renderCommandGovernanceSecondPilotLaunchHandoffPackPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Launch Handoff Pack preview.");
assert(app.includes("renderCommandGovernanceSecondPilotLaunchHandoffPackPreview"), "app.js is missing the top-level Governance Second Pilot Launch Handoff Pack preview.");
assert(app.includes("renderCommandGovernanceSecondPilotFirstReviewBridgePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot First Review Bridge preview.");
assert(app.includes("renderCommandGovernanceSecondPilotFirstReviewBridgePreview"), "app.js is missing the top-level Governance Second Pilot First Review Bridge preview.");
assert(app.includes("renderCommandGovernanceSecondPilotFirstReviewOutcomeWatchPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot First Review Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotFirstReviewOutcomeWatchPreview"), "app.js is missing the top-level Governance Second Pilot First Review Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotReviewLearningReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Review Learning Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotReviewLearningReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Review Learning Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionDecisionReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Decision Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionDecisionReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Decision Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionReadinessRoomPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Readiness Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionReadinessRoomPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Readiness Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionLaunchHandoffPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Launch Handoff preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionLaunchHandoffPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Launch Handoff preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionOutcomeWatchPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionOutcomeWatchPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionLearningHandoffPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Learning Handoff preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionLearningHandoffPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Learning Handoff preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionSupportReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Support Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionSupportReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Support Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchGatePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchGatePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchDecisionReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Decision Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchDecisionReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Decision Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReleaseRoomPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Release Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReleaseRoomPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Release Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchOutcomeWatchPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchOutcomeWatchPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLearningReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Learning Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLearningReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Learning Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketReadinessGatePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Market Readiness Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketReadinessGatePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Market Readiness Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchReadinessLedgerPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Launch-Readiness Ledger preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchReadinessLedgerPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Launch-Readiness Ledger preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchExpansionCouncilPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Expansion Council preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchExpansionCouncilPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Expansion Council preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketLaunchRoomPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Market Launch Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketLaunchRoomPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Market Launch Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchBuyerLaunchPackPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Buyer Launch Pack preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchBuyerLaunchPackPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Buyer Launch Pack preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchCouncilMinutesPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Council Minutes preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchCouncilMinutesPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Council Minutes preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchHandoffReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Handoff Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchHandoffReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Handoff Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchBuyerResponseWatchPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Buyer Response Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchBuyerResponseWatchPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Buyer Response Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMinutesApprovalReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Minutes Approval Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMinutesApprovalReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Minutes Approval Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchHandoffOutcomeReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Handoff Outcome Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchHandoffOutcomeReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Handoff Outcome Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketResponseLearningReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Market Response Learning Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketResponseLearningReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Market Response Learning Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchApprovalOutcomeMonitorPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Approval Outcome Monitor preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchApprovalOutcomeMonitorPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Approval Outcome Monitor preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchApprovalCloseoutReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Approval Closeout Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchApprovalCloseoutReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Approval Closeout Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchNextMarketActionReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Next-Market Action Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchNextMarketActionReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Next-Market Action Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketLearningReuseGatePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Market Learning Reuse Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketLearningReuseGatePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Market Learning Reuse Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchCloseoutArchivePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Closeout Archive preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchCloseoutArchivePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Closeout Archive preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchNextMarketOutcomeWatchPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Next-Market Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchNextMarketOutcomeWatchPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Next-Market Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketReuseActivationReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Market Reuse Activation Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketReuseActivationReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Market Reuse Activation Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchArchiveRetrievalDrillPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Archive Retrieval Drill preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchArchiveRetrievalDrillPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Archive Retrieval Drill preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchOutcomeEvidencePackPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Outcome Evidence Pack preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchOutcomeEvidencePackPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Outcome Evidence Pack preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchActivationRollbackDrillPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Activation Rollback Drill preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchActivationRollbackDrillPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Activation Rollback Drill preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchRetrievalEvidenceHandoffPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Retrieval Evidence Handoff preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchRetrievalEvidenceHandoffPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Retrieval Evidence Handoff preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchManagementReceiverRehearsalPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Management Receiver Rehearsal preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchManagementReceiverRehearsalPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Management Receiver Rehearsal preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchRollbackOutcomeReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Rollback Outcome Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchRollbackOutcomeReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Rollback Outcome Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchHandoffResponseWatchPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Handoff Response Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchHandoffResponseWatchPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Handoff Response Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReceiverAcceptanceReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Receiver Acceptance Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReceiverAcceptanceReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Receiver Acceptance Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchRollbackLearningReuseReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Rollback Learning Reuse Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchRollbackLearningReuseReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Rollback Learning Reuse Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchResponseRepairQueuePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Response Repair Queue preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchResponseRepairQueuePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Response Repair Queue preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchAcceptanceRepairDeskPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Acceptance Repair Desk preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchAcceptanceRepairDeskPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Acceptance Repair Desk preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReuseApprovalLanePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Reuse Approval Lane preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReuseApprovalLanePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Reuse Approval Lane preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchAcceptanceRecoveryBoardPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Launch Acceptance Recovery Board preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchAcceptanceRecoveryBoardPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Acceptance Recovery Board preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketHandoffAcceptancePassportPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Market Handoff Acceptance Passport preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketHandoffAcceptancePassportPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Market Handoff Acceptance Passport preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchAcceptanceReleaseReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchAcceptanceReleaseReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Acceptance Release Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchAcceptanceReleaseAuditRoomPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Audit Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchAcceptanceReleaseAuditRoomPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Acceptance Release Audit Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchHandoffReuseOutcomeWatchPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Handoff Reuse Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchHandoffReuseOutcomeWatchPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Handoff Reuse Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReleaseDecisionBriefPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Release Decision Brief preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReleaseDecisionBriefPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Release Decision Brief preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchAuditOutcomeReleaseReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Audit Outcome Release Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchAuditOutcomeReleaseReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Audit Outcome Release Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchNextMarketReleaseLoopPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Next-Market Release Loop preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchNextMarketReleaseLoopPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Next-Market Release Loop preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchDecisionArchivePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Decision Archive preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchDecisionArchivePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Decision Archive preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReceiptLearningLoopPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Receipt Learning Loop preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReceiptLearningLoopPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Receipt Learning Loop preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketProofHandoffPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Market Proof Handoff preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchMarketProofHandoffPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Market Proof Handoff preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchArchiveReviewRoomPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Archive Review Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchArchiveReviewRoomPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Archive Review Room preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLearningConsolePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Learning Console preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLearningConsolePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Learning Console preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchSponsorLaunchGatePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Sponsor Launch Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchSponsorLaunchGatePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Sponsor Launch Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReleaseCouncilPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Release Council preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchReleaseCouncilPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Release Council preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchPublicationSealPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Publication Seal preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchPublicationSealPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Publication Seal preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchMinutesPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Launch Minutes preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchMinutesPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Minutes preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchOutcomeWatchPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Launch Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchOutcomeWatchPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Outcome Watch preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchLearningReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Launch Learning Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchLearningReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Learning Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchCloseoutArchivePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Launch Closeout Archive preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchCloseoutArchivePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Closeout Archive preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchReuseGatePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Launch Reuse Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchReuseGatePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Reuse Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchLearningReleaseGatePreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Learning Release Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchLearningReleaseGatePreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Learning Release Gate preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchRetrievalDrillPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Retrieval Drill preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchRetrievalDrillPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Retrieval Drill preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchReuseReceiptPreview(model, autopilot)"), "Command Center is missing the Governance Second Pilot Expansion Wider Launch Reuse Receipt preview.");
assert(app.includes("renderCommandGovernanceSecondPilotExpansionWiderLaunchLaunchReuseReceiptPreview"), "app.js is missing the top-level Governance Second Pilot Expansion Wider Launch Reuse Receipt preview.");
assert(app.includes("renderCommandTenBuildLaunchTrainPreview(model, autopilot)"), "Command Center is missing the Ten-Build Release Train preview.");
assert(app.includes("renderCommandTenBuildLaunchTrainPreview"), "app.js is missing the top-level Ten-Build Release Train preview.");
assert(app.includes("buildCommandGuidanceSignoffLoopGovernance"), "app.js is missing the Signoff Loop Governance model.");
assert(app.includes("buildCommandGuidanceTrendLoopGovernance"), "app.js is missing the Trend Loop Governance model.");
assert(app.includes("buildCommandGuidanceAppealLoopGovernance"), "app.js is missing the Appeal Loop Governance model.");
assert(app.includes("buildCommandGuidanceGovernanceReleaseReceipt"), "app.js is missing the Governance Release Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceOutcomeMonitor"), "app.js is missing the Governance Outcome Monitor model.");
assert(app.includes("buildCommandGuidanceGovernanceRollbackLane"), "app.js is missing the Governance Rollback Lane model.");
assert(app.includes("buildCommandGuidanceGovernanceReleaseArchive"), "app.js is missing the Governance Release Archive model.");
assert(app.includes("buildCommandGuidanceGovernanceProofRepairQueue"), "app.js is missing the Governance Proof Repair Queue model.");
assert(app.includes("buildCommandGuidanceGovernanceCalmCloseout"), "app.js is missing the Governance Calm Closeout model.");
assert(app.includes("buildCommandGuidanceGovernanceAuditExport"), "app.js is missing the Governance Audit Export model.");
assert(app.includes("buildCommandGuidanceGovernanceProofSla"), "app.js is missing the Governance Proof SLA model.");
assert(app.includes("buildCommandGuidanceGovernanceLaunchEvidencePacket"), "app.js is missing the Governance Launch Evidence Packet model.");
assert(app.includes("buildCommandGuidanceGovernanceReviewerConsole"), "app.js is missing the Governance Reviewer Console model.");
assert(app.includes("buildCommandGuidanceGovernanceLaunchGateScore"), "app.js is missing the Governance Launch Gate Score model.");
assert(app.includes("buildCommandGuidanceGovernancePilotHandoffBoard"), "app.js is missing the Governance Pilot Handoff Board model.");
assert(app.includes("buildCommandGuidanceGovernanceLaunchRehearsalRoom"), "app.js is missing the Governance Launch Rehearsal Room model.");
assert(app.includes("buildCommandGuidanceGovernanceFirstPilotReadinessRoom"), "app.js is missing the Governance First Pilot Readiness Room model.");
assert(app.includes("buildCommandGuidanceGovernancePilotAcceptanceReceipt"), "app.js is missing the Governance Pilot Acceptance Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceLaunchProofBoard"), "app.js is missing the Governance Launch Proof Board model.");
assert(app.includes("buildCommandGuidanceGovernanceFirstPilotOperatingRhythm"), "app.js is missing the Governance First Pilot Operating Rhythm model.");
assert(app.includes("buildCommandGuidanceGovernancePilotSponsorUpdate"), "app.js is missing the Governance Pilot Sponsor Update model.");
assert(app.includes("buildCommandGuidanceGovernanceLaunchSupportDesk"), "app.js is missing the Governance Launch Support Desk model.");
assert(app.includes("buildCommandGuidanceGovernancePilotOutcomeLedger"), "app.js is missing the Governance Pilot Outcome Ledger model.");
assert(app.includes("buildCommandGuidanceGovernanceSponsorDecisionReceipt"), "app.js is missing the Governance Sponsor Decision Receipt model.");
assert(app.includes("buildCommandGuidanceGovernancePilotSupportCloseout"), "app.js is missing the Governance Pilot Support Closeout model.");
assert(app.includes("buildCommandGuidanceGovernancePilotLearningRelease"), "app.js is missing the Governance Pilot Learning Release model.");
assert(app.includes("buildCommandGuidanceGovernanceSponsorExpansionGate"), "app.js is missing the Governance Sponsor Expansion Gate model.");
assert(app.includes("buildCommandGuidanceGovernanceLaunchExpansionReceipt"), "app.js is missing the Governance Launch Expansion Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceScaledRolloutBoard"), "app.js is missing the Governance Scaled Rollout Board model.");
assert(app.includes("buildCommandGuidanceGovernanceExpansionSupportDesk"), "app.js is missing the Governance Expansion Support Desk model.");
assert(app.includes("buildCommandGuidanceGovernanceScaledRolloutProofBoard"), "app.js is missing the Governance Scaled Rollout Proof Board model.");
assert(app.includes("buildCommandGuidanceGovernanceRolloutSponsorUpdate"), "app.js is missing the Governance Rollout Sponsor Update model.");
assert(app.includes("buildCommandGuidanceGovernanceRolloutOutcomeLedger"), "app.js is missing the Governance Rollout Outcome Ledger model.");
assert(app.includes("buildCommandGuidanceGovernanceRolloutLearningReceipt"), "app.js is missing the Governance Rollout Learning Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceRolloutSponsorDecisionReceipt"), "app.js is missing the Governance Rollout Sponsor Decision Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceRolloutReuseGate"), "app.js is missing the Governance Rollout Reuse Gate model.");
assert(app.includes("buildCommandGuidanceGovernanceRolloutLearningReviewRoom"), "app.js is missing the Governance Rollout Learning Review Room model.");
assert(app.includes("buildCommandGuidanceGovernanceRolloutDecisionAuditPack"), "app.js is missing the Governance Rollout Decision Audit Pack model.");
assert(app.includes("buildCommandGuidanceGovernanceRolloutReuseActivationReceipt"), "app.js is missing the Governance Rollout Reuse Activation Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceRolloutActivationOutcomeWatch"), "app.js is missing the Governance Rollout Activation Outcome Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceRolloutAuditCloseoutReceipt"), "app.js is missing the Governance Rollout Audit Closeout Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceRolloutLaunchReadinessSeal"), "app.js is missing the Governance Rollout Launch Readiness Seal model.");
assert(app.includes("buildCommandGuidanceGovernanceFirstPilotProofBridge"), "app.js is missing the Governance First Pilot Proof Bridge model.");
assert(app.includes("buildCommandGuidanceGovernanceFirstPilotCommandRoom"), "app.js is missing the Governance First Pilot Command Room model.");
assert(app.includes("buildCommandGuidanceGovernanceFirstPilotOutcomeWatch"), "app.js is missing the Governance First Pilot Outcome Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceFirstPilotSupportReceipt"), "app.js is missing the Governance First Pilot Support Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceFirstPilotLearningRoom"), "app.js is missing the Governance First Pilot Learning Room model.");
assert(app.includes("buildCommandGuidanceGovernanceFirstPilotExpansionDecision"), "app.js is missing the Governance First Pilot Expansion Decision model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotReadiness"), "app.js is missing the Governance Second Pilot Readiness model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotLaunchRoom"), "app.js is missing the Governance Second Pilot Launch Room model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotOutcomeWatch"), "app.js is missing the Governance Second Pilot Outcome Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotSupportReceipt"), "app.js is missing the Governance Second Pilot Support Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotLearningRoom"), "app.js is missing the Governance Second Pilot Learning Room model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionGate"), "app.js is missing the Governance Second Pilot Expansion Gate model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotDecisionAuditPack"), "app.js is missing the Governance Second Pilot Decision Audit Pack model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotReuseActivation"), "app.js is missing the Governance Second Pilot Reuse Activation model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotActivationOutcomeWatch"), "app.js is missing the Governance Second Pilot Activation Outcome Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotAuditCloseoutReceipt"), "app.js is missing the Governance Second Pilot Audit Closeout Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotLaunchReadinessSeal"), "app.js is missing the Governance Second Pilot Launch Readiness Seal model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotSupportReadinessCloseout"), "app.js is missing the Governance Second Pilot Support Readiness Closeout model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotLaunchHandoffPack"), "app.js is missing the Governance Second Pilot Launch Handoff Pack model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotFirstReviewBridge"), "app.js is missing the Governance Second Pilot First Review Bridge model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotFirstReviewOutcomeWatch"), "app.js is missing the Governance Second Pilot First Review Outcome Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotReviewLearningReceipt"), "app.js is missing the Governance Second Pilot Review Learning Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionDecisionReceipt"), "app.js is missing the Governance Second Pilot Expansion Decision Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionReadinessRoom"), "app.js is missing the Governance Second Pilot Expansion Readiness Room model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionLaunchHandoff"), "app.js is missing the Governance Second Pilot Expansion Launch Handoff model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionOutcomeWatch"), "app.js is missing the Governance Second Pilot Expansion Outcome Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionLearningHandoff"), "app.js is missing the Governance Second Pilot Expansion Learning Handoff model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionSupportReceipt"), "app.js is missing the Governance Second Pilot Expansion Support Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchGate"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Gate model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchDecisionReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Decision Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchReleaseRoom"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Release Room model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchOutcomeWatch"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Outcome Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLearningReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Learning Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchMarketReadinessGate"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Readiness Gate model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLaunchReadinessLedger"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch-Readiness Ledger model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchExpansionCouncil"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Expansion Council model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchMarketLaunchRoom"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Launch Room model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchBuyerLaunchPack"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Buyer Launch Pack model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchCouncilMinutes"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Council Minutes model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchHandoffReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Handoff Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchBuyerResponseWatch"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Buyer Response Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchMinutesApprovalReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Minutes Approval Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchHandoffOutcomeReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Handoff Outcome Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchMarketResponseLearningReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Response Learning Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchApprovalOutcomeMonitor"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Approval Outcome Monitor model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchApprovalCloseoutReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Approval Closeout Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchNextMarketActionReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Next-Market Action Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchMarketLearningReuseGate"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Learning Reuse Gate model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchCloseoutArchive"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Closeout Archive model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchNextMarketOutcomeWatch"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Next-Market Outcome Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchMarketReuseActivationReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Reuse Activation Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchArchiveRetrievalDrill"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Archive Retrieval Drill model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchOutcomeEvidencePack"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Outcome Evidence Pack model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchActivationRollbackDrill"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Activation Rollback Drill model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchRetrievalEvidenceHandoff"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Retrieval Evidence Handoff model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchManagementReceiverRehearsal"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Management Receiver Rehearsal model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchRollbackOutcomeReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Rollback Outcome Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchHandoffResponseWatch"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Handoff Response Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchReceiverAcceptanceReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Receiver Acceptance Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchRollbackLearningReuseReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Rollback Learning Reuse Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchResponseRepairQueue"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Response Repair Queue model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchAcceptanceRepairDesk"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Acceptance Repair Desk model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchReuseApprovalLane"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Reuse Approval Lane model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLaunchAcceptanceRecoveryBoard"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Acceptance Recovery Board model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchMarketHandoffAcceptancePassport"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Handoff Acceptance Passport model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchAcceptanceReleaseReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchAcceptanceReleaseAuditRoom"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Audit Room model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchHandoffReuseOutcomeWatch"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Handoff Reuse Outcome Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchReleaseDecisionBrief"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Release Decision Brief model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchAuditOutcomeReleaseReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Audit Outcome Release Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchNextMarketReleaseLoop"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Next-Market Release Loop model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchDecisionArchive"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Decision Archive model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchReceiptLearningLoop"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Receipt Learning Loop model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchMarketProofHandoff"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Proof Handoff model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchArchiveReviewRoom"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Archive Review Room model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLearningConsole"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Learning Console model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchSponsorLaunchGate"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Sponsor Launch Gate model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchReleaseCouncil"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Release Council model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchPublicationSeal"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Publication Seal model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLaunchMinutes"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Minutes model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLaunchOutcomeWatch"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Outcome Watch model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLaunchLearningReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Learning Receipt model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLaunchCloseoutArchive"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Closeout Archive model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLaunchReuseGate"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Reuse Gate model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLaunchLearningReleaseGate"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Learning Release Gate model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLaunchRetrievalDrill"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Retrieval Drill model.");
assert(app.includes("buildCommandGuidanceGovernanceSecondPilotExpansionWiderLaunchLaunchReuseReceipt"), "app.js is missing the Governance Second Pilot Expansion Wider Launch Reuse Receipt model.");
assert(app.includes("buildCommandTenBuildLaunchTrain"), "app.js is missing the Ten-Build Release Train model.");
assert(app.includes("Proof acceptance"), "Buyer Response Watch should track proof acceptance.");
assert(app.includes("Support asks"), "Buyer Response Watch should track support asks.");
assert(app.includes("Rollback concerns"), "Buyer Response Watch should track rollback concerns.");
assert(app.includes("Sponsor movement"), "Buyer Response Watch should track sponsor movement.");
assert(app.includes("Country narrative"), "Buyer Response Watch should track country narrative.");
assert(app.includes("Signoff owner"), "Minutes Approval Receipt should track the signoff owner.");
assert(app.includes("Accepted gaps"), "Minutes Approval Receipt should track accepted gaps.");
assert(app.includes("Buyer-safe archive"), "Minutes Approval Receipt should track buyer-safe archive.");
assert(app.includes("Rollback memory"), "Minutes Approval Receipt should track rollback memory.");
assert(app.includes("Next-market approval window"), "Minutes Approval Receipt should track next-market approval window.");
assert(app.includes("Buyer response"), "Handoff Outcome Receipt should track buyer response.");
assert(app.includes("Proof acceptance"), "Handoff Outcome Receipt should track proof acceptance.");
assert(app.includes("Support asks"), "Handoff Outcome Receipt should track support asks.");
assert(app.includes("Rollback signal"), "Handoff Outcome Receipt should track rollback signal.");
assert(app.includes("Sponsor movement"), "Handoff Outcome Receipt should track sponsor movement.");
assert(app.includes("Next-market action"), "Handoff Outcome Receipt should track next-market action.");
assert(app.includes("Proof accepted"), "Market Response Learning Receipt should track accepted proof.");
assert(app.includes("Support routed"), "Market Response Learning Receipt should track routed support.");
assert(app.includes("Rollback closed"), "Market Response Learning Receipt should track rollback closure.");
assert(app.includes("Country narrative repair"), "Market Response Learning Receipt should track country narrative repair.");
assert(app.includes("Next-market guidance"), "Market Response Learning Receipt should track next-market guidance.");
assert(app.includes("Signoff movement"), "Approval Outcome Monitor should track signoff movement.");
assert(app.includes("Accepted-gap closure"), "Approval Outcome Monitor should track accepted-gap closure.");
assert(app.includes("Archive safety"), "Approval Outcome Monitor should track archive safety.");
assert(app.includes("Rollback quiet"), "Approval Outcome Monitor should track rollback quiet.");
assert(app.includes("Next-market decision"), "Approval Outcome Monitor should track the next-market decision.");
assert(app.includes("Buyer-response learning"), "Approval Outcome Monitor should track buyer-response learning.");
assert(app.includes("Final owner acceptance"), "Approval Closeout Receipt should track final owner acceptance.");
assert(app.includes("Buyer-safe archive"), "Approval Closeout Receipt should track the buyer-safe archive.");
assert(app.includes("Rollback note"), "Approval Closeout Receipt should track the rollback note.");
assert(app.includes("Learning lock"), "Approval Closeout Receipt should track the learning lock.");
assert(app.includes("Next review date"), "Approval Closeout Receipt should track the next review date.");
assert(app.includes("Launch handoff"), "Approval Closeout Receipt should track the launch handoff.");
assert(app.includes("Action owner"), "Next-Market Action Receipt should track the action owner.");
assert(app.includes("Action date"), "Next-Market Action Receipt should track the action date.");
assert(app.includes("Proof promise"), "Next-Market Action Receipt should track the proof promise.");
assert(app.includes("Support path"), "Next-Market Action Receipt should track the support path.");
assert(app.includes("Rollback option"), "Next-Market Action Receipt should track the rollback option.");
assert(app.includes("Sponsor line"), "Next-Market Action Receipt should track the sponsor line.");
assert(app.includes("Learning handoff"), "Next-Market Action Receipt should track the learning handoff.");
assert(app.includes("Reusable lesson"), "Market Learning Reuse Gate should track the reusable lesson.");
assert(app.includes("Tenant-only memory"), "Market Learning Reuse Gate should track tenant-only memory.");
assert(app.includes("Proof repair"), "Market Learning Reuse Gate should track proof repair.");
assert(app.includes("Sponsor approval"), "Market Learning Reuse Gate should track sponsor approval.");
assert(app.includes("Boundary reason"), "Market Learning Reuse Gate should track the boundary reason.");
assert(app.includes("Reuse surface"), "Market Learning Reuse Gate should track the reuse surface.");
assert(app.includes("Review lock"), "Market Learning Reuse Gate should track the review lock.");
assert(app.includes("Owner acceptance"), "Closeout Archive should track owner acceptance.");
assert(app.includes("Buyer-safe evidence"), "Closeout Archive should track buyer-safe evidence.");
assert(app.includes("Rollback note"), "Closeout Archive should track rollback note.");
assert(app.includes("Learning lock"), "Closeout Archive should track the learning lock.");
assert(app.includes("Next review date"), "Closeout Archive should track the next review date.");
assert(app.includes("Handoff receiver"), "Closeout Archive should track the handoff receiver.");
assert(app.includes("Archive index"), "Closeout Archive should track the archive index.");
assert(app.includes("Proof movement"), "Next-Market Outcome Watch should track proof movement.");
assert(app.includes("Sponsor response"), "Next-Market Outcome Watch should track sponsor response.");
assert(app.includes("Support calm"), "Next-Market Outcome Watch should track support calm.");
assert(app.includes("Rollback safety"), "Next-Market Outcome Watch should track rollback safety.");
assert(app.includes("Reusable learning"), "Next-Market Outcome Watch should track reusable learning.");
assert(app.includes("Next-market review"), "Next-Market Outcome Watch should track the next-market review lock.");
assert(app.includes("Activation surface"), "Market Reuse Activation Receipt should track the activation surface.");
assert(app.includes("Activation owner"), "Market Reuse Activation Receipt should track the activation owner.");
assert(app.includes("Sponsor approval"), "Market Reuse Activation Receipt should track sponsor approval.");
assert(app.includes("Rollback note"), "Market Reuse Activation Receipt should track the rollback note.");
assert(app.includes("Tenant boundary"), "Market Reuse Activation Receipt should track the tenant boundary.");
assert(app.includes("Review lock"), "Market Reuse Activation Receipt should track the review lock.");
assert(app.includes("Archive lookup"), "Archive Retrieval Drill should track archive lookup.");
assert(app.includes("Owner match"), "Archive Retrieval Drill should track owner match.");
assert(app.includes("Evidence path"), "Archive Retrieval Drill should track the evidence path.");
assert(app.includes("Rollback note"), "Archive Retrieval Drill should track rollback note.");
assert(app.includes("Learning lock"), "Archive Retrieval Drill should track the learning lock.");
assert(app.includes("Review date"), "Archive Retrieval Drill should track the review date.");
assert(app.includes("Handoff receiver"), "Archive Retrieval Drill should track the handoff receiver.");
assert(app.includes("Archive index"), "Archive Retrieval Drill should track the archive index.");
assert(app.includes("Outcome proof"), "Outcome Evidence Pack should track outcome proof.");
assert(app.includes("Sponsor response"), "Outcome Evidence Pack should track sponsor response.");
assert(app.includes("Support calm"), "Outcome Evidence Pack should track support calm.");
assert(app.includes("Rollback safety"), "Outcome Evidence Pack should track rollback safety.");
assert(app.includes("Reusable learning"), "Outcome Evidence Pack should track reusable learning.");
assert(app.includes("Review lock"), "Outcome Evidence Pack should track the review lock.");
assert(app.includes("Buyer-safe bundle"), "Outcome Evidence Pack should track the buyer-safe bundle.");
assert(app.includes("Management handoff"), "Outcome Evidence Pack should track management handoff.");
assert(app.includes("Activation surface"), "Activation Rollback Drill should track the activation surface.");
assert(app.includes("Rollback owner"), "Activation Rollback Drill should track the rollback owner.");
assert(app.includes("Sponsor approval"), "Activation Rollback Drill should track sponsor approval.");
assert(app.includes("Tenant boundary"), "Activation Rollback Drill should track the tenant boundary.");
assert(app.includes("Review lock"), "Activation Rollback Drill should track the review lock.");
assert(app.includes("Outcome watch"), "Activation Rollback Drill should track the outcome watch.");
assert(app.includes("Evidence pack"), "Activation Rollback Drill should track the evidence pack.");
assert(app.includes("Fallback guidance"), "Activation Rollback Drill should track fallback guidance.");
assert(app.includes("Archive lookup"), "Retrieval Evidence Handoff should track archive lookup.");
assert(app.includes("Owner acceptance"), "Retrieval Evidence Handoff should track owner acceptance.");
assert(app.includes("Evidence path"), "Retrieval Evidence Handoff should track evidence path.");
assert(app.includes("Rollback proof"), "Retrieval Evidence Handoff should track rollback proof.");
assert(app.includes("Learning lock"), "Retrieval Evidence Handoff should track the learning lock.");
assert(app.includes("Review date"), "Retrieval Evidence Handoff should track the review date.");
assert(app.includes("Receiver named"), "Retrieval Evidence Handoff should track the named receiver.");
assert(app.includes("Archive index"), "Retrieval Evidence Handoff should track the archive index.");
assert(app.includes("Handoff sentence"), "Retrieval Evidence Handoff should track the handoff sentence.");
assert(app.includes("Buyer-safe boundary"), "Retrieval Evidence Handoff should track the buyer-safe boundary.");
assert(app.includes("Receiver named"), "Management Receiver Rehearsal should track the named receiver.");
assert(app.includes("Evidence pack owner"), "Management Receiver Rehearsal should track the evidence pack owner.");
assert(app.includes("Decision sentence"), "Management Receiver Rehearsal should track the decision sentence.");
assert(app.includes("Support hold"), "Management Receiver Rehearsal should track the support hold.");
assert(app.includes("Rollback option"), "Management Receiver Rehearsal should track the rollback option.");
assert(app.includes("Learning reuse line"), "Management Receiver Rehearsal should track the learning reuse line.");
assert(app.includes("Next review"), "Management Receiver Rehearsal should track the next review.");
assert(app.includes("Read-back receipt"), "Management Receiver Rehearsal should track the read-back receipt.");
assert(app.includes("Acceptance path"), "Management Receiver Rehearsal should track the acceptance path.");
assert(app.includes("Escalation rule"), "Management Receiver Rehearsal should track the escalation rule.");
assert(app.includes("Surface restored"), "Rollback Outcome Receipt should track restored surface.");
assert(app.includes("Owner restored"), "Rollback Outcome Receipt should track restored owner.");
assert(app.includes("Sponsor restored"), "Rollback Outcome Receipt should track restored sponsor.");
assert(app.includes("Boundary restored"), "Rollback Outcome Receipt should track restored boundary.");
assert(app.includes("Review lock restored"), "Rollback Outcome Receipt should track restored review lock.");
assert(app.includes("Outcome watch restored"), "Rollback Outcome Receipt should track restored outcome watch.");
assert(app.includes("Evidence pack restored"), "Rollback Outcome Receipt should track restored evidence pack.");
assert(app.includes("Fallback guidance restored"), "Rollback Outcome Receipt should track restored fallback guidance.");
assert(app.includes("Drift checked"), "Rollback Outcome Receipt should track rollback drift check.");
assert(app.includes("Receiver notified"), "Rollback Outcome Receipt should track receiver notice.");
assert(app.includes("Receiver response"), "Handoff Response Watch should track receiver response.");
assert(app.includes("Proof acceptance"), "Handoff Response Watch should track proof acceptance.");
assert(app.includes("Rollback confidence"), "Handoff Response Watch should track rollback confidence.");
assert(app.includes("Learning reuse readiness"), "Handoff Response Watch should track learning reuse readiness.");
assert(app.includes("Next review movement"), "Handoff Response Watch should track next review movement.");
assert(app.includes("Support follow-through"), "Handoff Response Watch should track support follow-through.");
assert(app.includes("Sponsor signal"), "Handoff Response Watch should track sponsor signal.");
assert(app.includes("Evidence pack match"), "Handoff Response Watch should track evidence pack match.");
assert(app.includes("Boundary still safe"), "Handoff Response Watch should track boundary safety.");
assert(app.includes("Escalation outcome"), "Handoff Response Watch should track escalation outcome.");
assert(app.includes("Receiver accepted"), "Receiver Acceptance Receipt should track accepted outcomes.");
assert(app.includes("Receiver held"), "Receiver Acceptance Receipt should track held outcomes.");
assert(app.includes("Receiver escalated"), "Receiver Acceptance Receipt should track escalated outcomes.");
assert(app.includes("Receiver returned"), "Receiver Acceptance Receipt should track returned outcomes.");
assert(app.includes("Proof response"), "Receiver Acceptance Receipt should track proof response.");
assert(app.includes("Owner acceptance"), "Receiver Acceptance Receipt should track owner acceptance.");
assert(app.includes("Support hold"), "Receiver Acceptance Receipt should track support hold.");
assert(app.includes("Rollback option"), "Receiver Acceptance Receipt should track rollback option.");
assert(app.includes("Learning reuse line"), "Receiver Acceptance Receipt should track learning reuse line.");
assert(app.includes("Next review intact"), "Receiver Acceptance Receipt should track next review integrity.");
assert(app.includes("Restored rollback controls"), "Rollback Learning Reuse Receipt should track restored rollback controls.");
assert(app.includes("Tenant-safe learning"), "Rollback Learning Reuse Receipt should track tenant-safe learning.");
assert(app.includes("Local-only memory"), "Rollback Learning Reuse Receipt should track local-only memory.");
assert(app.includes("Proof repair wait"), "Rollback Learning Reuse Receipt should track proof repair wait.");
assert(app.includes("Reuse surface"), "Rollback Learning Reuse Receipt should track the reuse surface.");
assert(app.includes("Owner approval"), "Rollback Learning Reuse Receipt should track owner approval.");
assert(app.includes("Boundary reason"), "Rollback Learning Reuse Receipt should track the boundary reason.");
assert(app.includes("Review lock"), "Rollback Learning Reuse Receipt should track the review lock.");
assert(app.includes("Proof repair"), "Response Repair Queue should track proof repair.");
assert(app.includes("Receiver follow-up"), "Response Repair Queue should track receiver follow-up.");
assert(app.includes("Rollback confidence repair"), "Response Repair Queue should track rollback confidence repair.");
assert(app.includes("Support task"), "Response Repair Queue should track support tasks.");
assert(app.includes("Sponsor nudge"), "Response Repair Queue should track sponsor nudges.");
assert(app.includes("Tenant-safe learning hold"), "Response Repair Queue should track tenant-safe learning holds.");
assert(app.includes("Repair owner"), "Response Repair Queue should track repair owner.");
assert(app.includes("Repair due"), "Response Repair Queue should track repair due date.");
assert(app.includes("Held outcome"), "Acceptance Repair Desk should track held outcomes.");
assert(app.includes("Escalated outcome"), "Acceptance Repair Desk should track escalated outcomes.");
assert(app.includes("Returned outcome"), "Acceptance Repair Desk should track returned outcomes.");
assert(app.includes("Proof-wait outcome"), "Acceptance Repair Desk should track proof-wait outcomes.");
assert(app.includes("Local-only outcome"), "Acceptance Repair Desk should track local-only outcomes.");
assert(app.includes("Owner recovery"), "Acceptance Repair Desk should track owner recovery.");
assert(app.includes("Proof recovery"), "Acceptance Repair Desk should track proof recovery.");
assert(app.includes("Support recovery"), "Acceptance Repair Desk should track support recovery.");
assert(app.includes("Rollback recovery"), "Acceptance Repair Desk should track rollback recovery.");
assert(app.includes("Learning recovery"), "Acceptance Repair Desk should track learning recovery.");
assert(app.includes("Review recovery"), "Acceptance Repair Desk should track review recovery.");
assert(app.includes("Proof-repaired learning"), "Reuse Approval Lane should track proof-repaired learning.");
assert(app.includes("Boundary reason"), "Reuse Approval Lane should track the boundary reason.");
assert(app.includes("Owner signoff"), "Reuse Approval Lane should track owner signoff.");
assert(app.includes("Review lock"), "Reuse Approval Lane should track the review lock.");
assert(app.includes("Support stability"), "Reuse Approval Lane should track support stability.");
assert(app.includes("Tenant-safe release"), "Reuse Approval Lane should track tenant-safe release.");
assert(app.includes("Approval decision"), "Reuse Approval Lane should track the approval decision.");
assert(app.includes("Release surface"), "Reuse Approval Lane should track the release surface.");
assert(app.includes("Repaired blockers"), "Launch Acceptance Recovery Board should track repaired blockers.");
assert(app.includes("Waiting blockers"), "Launch Acceptance Recovery Board should track waiting blockers.");
assert(app.includes("Escalated blockers"), "Launch Acceptance Recovery Board should track escalated blockers.");
assert(app.includes("Ready for reuse"), "Launch Acceptance Recovery Board should track ready-for-reuse blockers.");
assert(app.includes("Proof repair"), "Launch Acceptance Recovery Board should track proof repair.");
assert(app.includes("Rollback safety"), "Launch Acceptance Recovery Board should track rollback safety.");
assert(app.includes("Market handoff"), "Launch Acceptance Recovery Board should track market handoff.");
assert(app.includes("Proof pack"), "Market Handoff Acceptance Passport should track proof pack.");
assert(app.includes("Owner receipt"), "Market Handoff Acceptance Passport should track owner receipt.");
assert(app.includes("Rollback receipt"), "Market Handoff Acceptance Passport should track rollback receipt.");
assert(app.includes("Support receipt"), "Market Handoff Acceptance Passport should track support receipt.");
assert(app.includes("Learning boundary"), "Market Handoff Acceptance Passport should track learning boundary.");
assert(app.includes("Review receipt"), "Market Handoff Acceptance Passport should track review receipt.");
assert(app.includes("Buyer-safe summary"), "Market Handoff Acceptance Passport should track buyer-safe summary.");
assert(app.includes("Reuse passport"), "Market Handoff Acceptance Passport should track reuse passport.");
assert(app.includes("Owner signoff"), "Acceptance Release Receipt should track owner signoff.");
assert(app.includes("Boundary reason"), "Acceptance Release Receipt should track boundary reason.");
assert(app.includes("Review lock"), "Acceptance Release Receipt should track review lock.");
assert(app.includes("Support stability"), "Acceptance Release Receipt should track support stability.");
assert(app.includes("Market handoff proof"), "Acceptance Release Receipt should track market handoff proof.");
assert(app.includes("Rollback option"), "Acceptance Release Receipt should track rollback option.");
assert(app.includes("Buyer-safe release"), "Acceptance Release Receipt should track buyer-safe release.");
assert(app.includes("Reuse release"), "Acceptance Release Receipt should track reuse release.");
assert(app.includes("Proof trail"), "Acceptance Release Audit Room should track proof trail.");
assert(app.includes("Rollback option"), "Acceptance Release Audit Room should track rollback option.");
assert(app.includes("Reusable learning"), "Acceptance Release Audit Room should track reusable learning.");
assert(app.includes("Boundary control"), "Acceptance Release Audit Room should track boundary control.");
assert(app.includes("Launch handoff"), "Acceptance Release Audit Room should track launch handoff.");
assert(app.includes("Accepted reuse"), "Handoff Reuse Outcome Watch should track accepted reuse.");
assert(app.includes("Proof repair"), "Handoff Reuse Outcome Watch should track proof repair.");
assert(app.includes("Support action"), "Handoff Reuse Outcome Watch should track support action.");
assert(app.includes("Rollback learning"), "Handoff Reuse Outcome Watch should track rollback learning.");
assert(app.includes("Launch hold"), "Handoff Reuse Outcome Watch should track launch hold.");
assert(app.includes("Next market move"), "Handoff Reuse Outcome Watch should track next market movement.");
assert(app.includes("Release Decision Brief"), "Release Decision Brief release label is missing.");
assert(app.includes("Approve"), "Release Decision Brief should track approval.");
assert(app.includes("Hold"), "Release Decision Brief should track holds.");
assert(app.includes("Rework"), "Release Decision Brief should track rework.");
assert(app.includes("Rollback"), "Release Decision Brief should track rollback.");
assert(app.includes("Support"), "Release Decision Brief should track support.");
assert(app.includes("Next market"), "Release Decision Brief should track next market movement.");
assert(app.includes("Audit Outcome Release Receipt"), "Audit Outcome Release Receipt release label is missing.");
assert(app.includes("Owner acceptance"), "Audit Outcome Release Receipt should track owner acceptance.");
assert(app.includes("Proof status"), "Audit Outcome Release Receipt should track proof status.");
assert(app.includes("Support action"), "Audit Outcome Release Receipt should track support action.");
assert(app.includes("Rollback learning"), "Audit Outcome Release Receipt should track rollback learning.");
assert(app.includes("Reusable learning"), "Audit Outcome Release Receipt should track reusable learning.");
assert(app.includes("Launch handoff"), "Audit Outcome Release Receipt should track launch handoff.");
assert(app.includes("Next-Market Release Loop"), "Next-Market Release Loop release label is missing.");
assert(app.includes("Sponsor movement"), "Next-Market Release Loop should track sponsor movement.");
assert(app.includes("Support recovery"), "Next-Market Release Loop should track support recovery.");
assert(app.includes("Proof carryover"), "Next-Market Release Loop should track proof carryover.");
assert(app.includes("Learning reuse"), "Next-Market Release Loop should track learning reuse.");
assert(app.includes("Rollback guard"), "Next-Market Release Loop should track rollback guard.");
assert(app.includes("Market release"), "Next-Market Release Loop should track market release.");
assert(app.includes("Decision Archive"), "Decision Archive release label is missing.");
assert(app.includes("Audit trail"), "Decision Archive should track the audit trail.");
assert(app.includes("Archived lanes"), "Decision Archive should summarize archived lanes.");
assert(app.includes("Launch review"), "Decision Archive should support launch review language.");
assert(app.includes("Receipt Learning Loop"), "Receipt Learning Loop release label is missing.");
assert(app.includes("Archive lesson"), "Receipt Learning Loop should track the archive lesson.");
assert(app.includes("Privacy boundary"), "Receipt Learning Loop should track the privacy boundary.");
assert(app.includes("Review cadence"), "Receipt Learning Loop should track review cadence.");
assert(app.includes("Market Proof Handoff"), "Market Proof Handoff release label is missing.");
assert(app.includes("Sponsor proof"), "Market Proof Handoff should track sponsor proof.");
assert(app.includes("Buyer story"), "Market Proof Handoff should track the buyer story.");
assert(app.includes("Reuse boundary"), "Market Proof Handoff should track reuse boundary.");
assert(app.includes("Market packet"), "Market Proof Handoff should track the market packet.");
assert(app.includes("Archive Review Room"), "Archive Review Room release label is missing.");
assert(app.includes("Archive proof"), "Archive Review Room should track archive proof.");
assert(app.includes("Learning receipt"), "Archive Review Room should track the learning receipt.");
assert(app.includes("Privacy gate"), "Archive Review Room should track the privacy gate.");
assert(app.includes("Proof gate"), "Archive Review Room should track the proof gate.");
assert(app.includes("Launch handoff"), "Archive Review Room should track launch handoff.");
assert(app.includes("Learning Console"), "Learning Console release label is missing.");
assert(app.includes("Archive lesson"), "Learning Console should track archive lessons.");
assert(app.includes("Market lesson"), "Learning Console should track market lessons.");
assert(app.includes("Sponsor proof"), "Learning Console should track sponsor proof.");
assert(app.includes("Local-only memory"), "Learning Console should track local-only memory.");
assert(app.includes("Proof debt"), "Learning Console should track proof debt.");
assert(app.includes("Next-market review"), "Learning Console should track next-market review cadence.");
assert(app.includes("Sponsor Launch Gate"), "Sponsor Launch Gate release label is missing.");
assert(app.includes("Buyer story"), "Sponsor Launch Gate should track buyer story.");
assert(app.includes("Learning release"), "Sponsor Launch Gate should track learning release.");
assert(app.includes("Support promise"), "Sponsor Launch Gate should track support promise.");
assert(app.includes("Rollback route"), "Sponsor Launch Gate should track rollback route.");
assert(app.includes("Launch date"), "Sponsor Launch Gate should track launch date.");
assert(app.includes("Release Council"), "Release Council release label is missing.");
assert(app.includes("Council agenda"), "Release Council should track the council agenda.");
assert(app.includes("Proof objections"), "Release Council should track proof objections.");
assert(app.includes("Privacy acceptance"), "Release Council should track privacy acceptance.");
assert(app.includes("Owner acceptance"), "Release Council should track owner acceptance.");
assert(app.includes("Final release"), "Release Council should track final release posture.");
assert(app.includes("Publication Seal"), "Publication Seal release label is missing.");
assert(app.includes("Council decision"), "Publication Seal should track the council decision.");
assert(app.includes("Privacy boundary"), "Publication Seal should track the privacy boundary.");
assert(app.includes("Support readiness"), "Publication Seal should track support readiness.");
assert(app.includes("Rollback route"), "Publication Seal should track the rollback route.");
assert(app.includes("Publication packet"), "Publication Seal should track the publication packet.");
assert(app.includes("Launch Minutes"), "Launch Minutes release label is missing.");
assert(app.includes("Sponsor decision"), "Launch Minutes should track the sponsor decision.");
assert(app.includes("Owner acceptance"), "Launch Minutes should track owner acceptance.");
assert(app.includes("Proof debt"), "Launch Minutes should track proof debt.");
assert(app.includes("Support route"), "Launch Minutes should track the support route.");
assert(app.includes("Next review"), "Launch Minutes should track next review.");
assert(app.includes("Launch Outcome Watch"), "Launch Outcome Watch release label is missing.");
assert(app.includes("Launch response"), "Launch Outcome Watch should track the launch response.");
assert(app.includes("Sponsor movement"), "Launch Outcome Watch should track sponsor movement.");
assert(app.includes("Proof acceptance"), "Launch Outcome Watch should track proof acceptance.");
assert(app.includes("Support pressure"), "Launch Outcome Watch should track support pressure.");
assert(app.includes("Rollback quiet"), "Launch Outcome Watch should track rollback quiet.");
assert(app.includes("Owner cadence"), "Launch Outcome Watch should track owner cadence.");
assert(app.includes("Next-market learning"), "Launch Outcome Watch should track next-market learning.");
assert(app.includes("Minutes trail"), "Launch Outcome Watch should track the minutes trail.");
assert(app.includes("Launch Learning Receipt"), "Launch Learning Receipt release label is missing.");
assert(app.includes("Outcome evidence"), "Launch Learning Receipt should track outcome evidence.");
assert(app.includes("Tenant-safe lesson"), "Launch Learning Receipt should track tenant-safe lessons.");
assert(app.includes("Proof repair"), "Launch Learning Receipt should track proof repair.");
assert(app.includes("Support retune"), "Launch Learning Receipt should track support retune.");
assert(app.includes("Rollback memory"), "Launch Learning Receipt should track rollback memory.");
assert(app.includes("Next-market guidance"), "Launch Learning Receipt should track next-market guidance.");
assert(app.includes("Learning boundary"), "Launch Learning Receipt should track the learning boundary.");
assert(app.includes("Launch Closeout Archive"), "Launch Closeout Archive release label is missing.");
assert(app.includes("Archive packet"), "Launch Closeout Archive should track the archive packet.");
assert(app.includes("Minutes archive"), "Launch Closeout Archive should track minutes archive.");
assert(app.includes("Outcome watch"), "Launch Closeout Archive should track the outcome watch.");
assert(app.includes("Learning receipt"), "Launch Closeout Archive should track the learning receipt.");
assert(app.includes("Proof repair trail"), "Launch Closeout Archive should track the proof repair trail.");
assert(app.includes("Support route"), "Launch Closeout Archive should track the support route.");
assert(app.includes("Rollback memory"), "Launch Closeout Archive should track rollback memory.");
assert(app.includes("Next-market handoff"), "Launch Closeout Archive should track next-market handoff.");
assert(app.includes("Launch Reuse Gate"), "Launch Reuse Gate release label is missing.");
assert(app.includes("Archive retrieval"), "Launch Reuse Gate should track archive retrieval.");
assert(app.includes("Reusable guidance"), "Launch Reuse Gate should track reusable guidance.");
assert(app.includes("Tenant-local memory"), "Launch Reuse Gate should track tenant-local memory.");
assert(app.includes("Proof repair return"), "Launch Reuse Gate should track proof repair return.");
assert(app.includes("Support retune return"), "Launch Reuse Gate should track support retune return.");
assert(app.includes("Rollback rule"), "Launch Reuse Gate should track rollback rule.");
assert(app.includes("Next-market fit"), "Launch Reuse Gate should track next-market fit.");
assert(app.includes("Approval cadence"), "Launch Reuse Gate should track approval cadence.");
assert(app.includes("Learning Release Gate"), "Learning Release Gate release label is missing.");
assert(app.includes("Release approval"), "Learning Release Gate should track release approval.");
assert(app.includes("Hold boundary"), "Learning Release Gate should track hold boundary.");
assert(app.includes("Retune path"), "Learning Release Gate should track the retune path.");
assert(app.includes("Local memory shelf"), "Learning Release Gate should track the local memory shelf.");
assert(app.includes("Guidance surface"), "Learning Release Gate should track the guidance surface.");
assert(app.includes("Observation window"), "Learning Release Gate should track the observation window.");
assert(app.includes("Rollback guard"), "Learning Release Gate should track the rollback guard.");
assert(app.includes("Market release packet"), "Learning Release Gate should track the market release packet.");
assert(app.includes("Retrieval Drill"), "Retrieval Drill release label is missing.");
assert(app.includes("Owner lookup"), "Retrieval Drill should track owner lookup.");
assert(app.includes("Date lookup"), "Retrieval Drill should track date lookup.");
assert(app.includes("Proof trail"), "Retrieval Drill should track the proof trail.");
assert(app.includes("Support route"), "Retrieval Drill should track the support route.");
assert(app.includes("Rollback memory"), "Retrieval Drill should track rollback memory.");
assert(app.includes("Next-market handoff"), "Retrieval Drill should track next-market handoff.");
assert(app.includes("Archive index"), "Retrieval Drill should track the archive index.");
assert(app.includes("Retrieval receipt"), "Retrieval Drill should track the retrieval receipt.");
assert(app.includes("Reuse Receipt"), "Reuse Receipt release label is missing.");
assert(app.includes("Approver"), "Reuse Receipt should track the approver.");
assert(app.includes("Reusable guidance"), "Reuse Receipt should track reusable guidance.");
assert(app.includes("Tenant-local memory"), "Reuse Receipt should track tenant-local memory.");
assert(app.includes("Proof return"), "Reuse Receipt should track proof return.");
assert(app.includes("Support return"), "Reuse Receipt should track support return.");
assert(app.includes("Next-market date"), "Reuse Receipt should track next-market date.");
assert(app.includes("Rollback guard"), "Reuse Receipt should track rollback guard.");
assert(app.includes("Receipt archive"), "Reuse Receipt should track receipt archive.");
assert(app.includes("Ten-Build Release Train"), "Ten-Build Release Train label is missing.");
assert(app.includes("Global Launch Control Tower"), "Ten-build train should include Global Launch Control Tower.");
assert(app.includes("Operating Telemetry Board"), "Ten-build train should include Operating Telemetry Board.");
assert(app.includes("First-Customer Proof Inbox"), "Ten-build train should include First-Customer Proof Inbox.");
assert(app.includes("Launch Readiness Lock"), "Ten-build train should include Launch Readiness Lock.");
assert(app.includes("Pilot Dry Run Board"), "Ten-build train should include Pilot Dry Run Board.");
assert(app.includes("Country Launch Pack"), "Ten-build train should include Country Launch Pack.");
assert(app.includes("Sponsor Launch Script"), "Ten-build train should include Sponsor Launch Script.");
assert(app.includes("Buyer-Safe Proof Route"), "Ten-build train should include Buyer-Safe Proof Route.");
assert(app.includes("Market Proof Replay"), "Ten-build train should include Market Proof Replay.");
assert(app.includes("Release Receipt"), "Ten-build train should include Release Receipt.");
assert(app.includes("Customer Launch Flywheel"), "Customer Launch Flywheel release label is missing.");
assert(app.includes("Country Rollout Sandbox"), "Customer launch flywheel should include Country Rollout Sandbox.");
assert(app.includes("Renewal Confidence Room"), "Customer launch flywheel should include Renewal Confidence Room.");
assert(app.includes("Expansion Trigger Lab"), "Customer launch flywheel should include Expansion Trigger Lab.");
assert(app.includes("Success Rhythm Coach"), "Customer launch flywheel should include Success Rhythm Coach.");
assert(app.includes("Adoption Heatmap"), "Customer launch flywheel should include Adoption Heatmap.");
assert(app.includes("Day-1 Onboarding Console"), "Customer launch flywheel should include Day-1 Onboarding Console.");
assert(app.includes("First Buyer Evidence Room"), "Customer launch flywheel should include First Buyer Evidence Room.");
assert(app.includes("Implementation Command Map"), "Customer launch flywheel should include Implementation Command Map.");
assert(app.includes("Pilot Contract Room"), "Customer launch flywheel should include Pilot Contract Room.");
assert(app.includes("renderCommandCustomerLaunchFlywheelPreview"), "app.js is missing the Customer Launch Flywheel render path.");
assert(app.includes("${renderCommandCustomerLaunchFlywheelPreview(model, autopilot)}"), "Command Center is missing the Customer Launch Flywheel preview call.");
assert(app.includes("buildCommandCustomerLaunchFlywheel"), "app.js is missing the Customer Launch Flywheel model.");
assert(app.includes('action === "copy-command-customer-launch-flywheel"'), "app.js is missing the Customer Launch Flywheel copy action.");
assert(app.includes("Customer Success Command Center"), "Customer Success Command Center release label is missing.");
assert(app.includes("Renewal Expansion Board"), "Customer success command should include Renewal Expansion Board.");
assert(app.includes("Country Pilot Pack"), "Customer success command should include Country Pilot Pack.");
assert(app.includes("Implementation Learning Loop"), "Customer success command should include Implementation Learning Loop.");
assert(app.includes("Customer Outcome Studio"), "Customer success command should include Customer Outcome Studio.");
assert(app.includes("Reference Approval Lane"), "Customer success command should include Reference Approval Lane.");
assert(app.includes("Account Health Map"), "Customer success command should include Account Health Map.");
assert(app.includes("Launch Cohort Control"), "Customer success command should include Launch Cohort Control.");
assert(app.includes("Reference Readiness Room"), "Customer success command should include Reference Readiness Room.");
assert(app.includes("Customer Proof Scorecard"), "Customer success command should include Customer Proof Scorecard.");
assert(app.includes("renderCommandCustomerSuccessCenterPreview"), "app.js is missing the Customer Success Command Center render path.");
assert(app.includes("${renderCommandCustomerSuccessCenterPreview(model, autopilot)}"), "Command Center is missing the Customer Success Command Center preview call.");
assert(app.includes("buildCommandCustomerSuccessCenter"), "app.js is missing the Customer Success Command Center model.");
assert(app.includes('action === "copy-command-customer-success-center"'), "app.js is missing the Customer Success Command Center copy action.");
assert(app.includes("Live Pilot Control Room"), "Live Pilot Control Room release label is missing.");
assert(app.includes("Launch Decision Room"), "Live pilot control should include Launch Decision Room.");
assert(app.includes("Production Data Guard"), "Live pilot control should include Production Data Guard.");
assert(app.includes("Private Backend Handoff"), "Live pilot control should include Private Backend Handoff.");
assert(app.includes("Support SLA Console"), "Live pilot control should include Support SLA Console.");
assert(app.includes("Billing Access Gate"), "Live pilot control should include Billing Access Gate.");
assert(app.includes("Staging Pilot Mirror"), "Live pilot control should include Staging Pilot Mirror.");
assert(app.includes("Customer Learning Release Gate"), "Live pilot control should include Customer Learning Release Gate.");
assert(app.includes("Launch Evidence Vault"), "Live pilot control should include Launch Evidence Vault.");
assert(app.includes("Pilot Customer Board"), "Live pilot control should include Pilot Customer Board.");
assert(app.includes("renderCommandLivePilotControlRoomPreview"), "app.js is missing the Live Pilot Control Room render path.");
assert(app.includes("${renderCommandLivePilotControlRoomPreview(model, autopilot)}"), "Command Center is missing the Live Pilot Control Room preview call.");
assert(app.includes("buildCommandLivePilotControlRoom"), "app.js is missing the Live Pilot Control Room model.");
assert(app.includes('action === "copy-command-live-pilot-control-room"'), "app.js is missing the Live Pilot Control Room copy action.");
assert(app.includes("First Live Tenant Launch Room"), "First Live Tenant Launch Room release label is missing.");
assert(app.includes("Launch Risk Closeout"), "First live tenant launch should include Launch Risk Closeout.");
assert(app.includes("First Customer Success Pulse"), "First live tenant launch should include First Customer Success Pulse.");
assert(app.includes("Billing Trial Activation"), "First live tenant launch should include Billing Trial Activation.");
assert(app.includes("Support Launch Rhythm"), "First live tenant launch should include Support Launch Rhythm.");
assert(app.includes("Pilot Data Privacy Receipt"), "First live tenant launch should include Pilot Data Privacy Receipt.");
assert(app.includes("Tenant Access Activation"), "First live tenant launch should include Tenant Access Activation.");
assert(app.includes("Live Pilot Go-No-Go Receipt"), "First live tenant launch should include Live Pilot Go-No-Go Receipt.");
assert(app.includes("First Live Tenant Shell"), "First live tenant launch should include First Live Tenant Shell.");
assert(app.includes("Pilot Data Import Runbook"), "First live tenant launch should include Pilot Data Import Runbook.");
assert(app.includes("renderCommandFirstLiveTenantLaunchRoomPreview"), "app.js is missing the First Live Tenant Launch Room render path.");
assert(app.includes("${renderCommandFirstLiveTenantLaunchRoomPreview(model, autopilot)}"), "Command Center is missing the First Live Tenant Launch Room preview call.");
assert(app.includes("buildCommandFirstLiveTenantLaunchRoom"), "app.js is missing the First Live Tenant Launch Room model.");
assert(app.includes('action === "copy-command-first-live-tenant-launch-room"'), "app.js is missing the First Live Tenant Launch Room copy action.");
assert(app.includes("Live Tenant Learning Control Room"), "Live Tenant Learning Control Room release label is missing.");
assert(app.includes("First Tenant Renewal Signal"), "Live tenant learning should include First Tenant Renewal Signal.");
assert(app.includes("Support-to-Product Feedback Loop"), "Live tenant learning should include Support-to-Product Feedback Loop.");
assert(app.includes("Tenant Health Recovery Queue"), "Live tenant learning should include Tenant Health Recovery Queue.");
assert(app.includes("Usage Adoption Signal"), "Live tenant learning should include Usage Adoption Signal.");
assert(app.includes("Live Tenant Retention Ledger"), "Live tenant learning should include Live Tenant Retention Ledger.");
assert(app.includes("Tenant Feedback Capture"), "Live tenant learning should include Tenant Feedback Capture.");
assert(app.includes("Live Tenant Learning Receipt"), "Live tenant learning should include Live Tenant Learning Receipt.");
assert(app.includes("First Tenant Support Watch"), "Live tenant learning should include First Tenant Support Watch.");
assert(app.includes("Tenant Import Dry Run Evidence"), "Live tenant learning should include Tenant Import Dry Run Evidence.");
assert(app.includes("renderCommandLiveTenantLearningControlRoomPreview"), "app.js is missing the Live Tenant Learning Control Room render path.");
assert(app.includes("${renderCommandLiveTenantLearningControlRoomPreview(model, autopilot)}"), "Command Center is missing the Live Tenant Learning Control Room preview call.");
assert(app.includes("buildCommandLiveTenantLearningControlRoom"), "app.js is missing the Live Tenant Learning Control Room model.");
assert(app.includes('action === "copy-command-live-tenant-learning-control-room"'), "app.js is missing the Live Tenant Learning Control Room copy action.");
assert(app.includes("Second Tenant Readiness Control Room"), "Second Tenant Readiness Control Room release label is missing.");
assert(app.includes("Second Tenant Launch Decision"), "Second tenant readiness should include Second Tenant Launch Decision.");
assert(app.includes("Roadmap-to-Release Receipt"), "Second tenant readiness should include Roadmap-to-Release Receipt.");
assert(app.includes("Cross-Tenant Boundary Check"), "Second tenant readiness should include Cross-Tenant Boundary Check.");
assert(app.includes("Second Tenant Pilot Pack"), "Second tenant readiness should include Second Tenant Pilot Pack.");
assert(app.includes("Product Change Impact Preview"), "Second tenant readiness should include Product Change Impact Preview.");
assert(app.includes("Reuse Safety Approval Lane"), "Second tenant readiness should include Reuse Safety Approval Lane.");
assert(app.includes("Second Tenant Readiness Mirror"), "Second tenant readiness should include Second Tenant Readiness Mirror.");
assert(app.includes("Product Roadmap Evidence Link"), "Second tenant readiness should include Product Roadmap Evidence Link.");
assert(app.includes("Tenant Learning Reuse Gate"), "Second tenant readiness should include Tenant Learning Reuse Gate.");
assert(app.includes("renderCommandSecondTenantReadinessControlRoomPreview"), "app.js is missing the Second Tenant Readiness Control Room render path.");
assert(app.includes("${renderCommandSecondTenantReadinessControlRoomPreview(model, autopilot)}"), "Command Center is missing the Second Tenant Readiness Control Room preview call.");
assert(app.includes("buildCommandSecondTenantReadinessControlRoom"), "app.js is missing the Second Tenant Readiness Control Room model.");
assert(app.includes('action === "copy-command-second-tenant-readiness-control-room"'), "app.js is missing the Second Tenant Readiness Control Room copy action.");
assert(app.includes("Multi-Tenant Launch Control Room"), "Multi-Tenant Launch Control Room release label is missing.");
assert(app.includes("Launch Risk Simulation Room"), "Multi-tenant launch should include Launch Risk Simulation Room.");
assert(app.includes("Multi-Environment Release Plan"), "Multi-tenant launch should include Multi-Environment Release Plan.");
assert(app.includes("Expansion Pricing Readiness"), "Multi-tenant launch should include Expansion Pricing Readiness.");
assert(app.includes("Shared Learning Consent Vault"), "Multi-tenant launch should include Shared Learning Consent Vault.");
assert(app.includes("Multi-Tenant Support Model"), "Multi-tenant launch should include Multi-Tenant Support Model.");
assert(app.includes("Tenant Country Fit Matrix"), "Multi-tenant launch should include Tenant Country Fit Matrix.");
assert(app.includes("Multi-Tenant Launch Governance"), "Multi-tenant launch should include Multi-Tenant Launch Governance.");
assert(app.includes("Cross-Tenant Learning Ledger"), "Multi-tenant launch should include Cross-Tenant Learning Ledger.");
assert(app.includes("Second Tenant Import Handoff"), "Multi-tenant launch should include Second Tenant Import Handoff.");
assert(app.includes("renderCommandMultiTenantLaunchControlRoomPreview"), "app.js is missing the Multi-Tenant Launch Control Room render path.");
assert(app.includes("${renderCommandMultiTenantLaunchControlRoomPreview(model, autopilot)}"), "Command Center is missing the Multi-Tenant Launch Control Room preview call.");
assert(app.includes("buildCommandMultiTenantLaunchControlRoom"), "app.js is missing the Multi-Tenant Launch Control Room model.");
assert(app.includes('action === "copy-command-multi-tenant-launch-control-room"'), "app.js is missing the Multi-Tenant Launch Control Room copy action.");
assert(app.includes("Production Pilot Control Room"), "Production Pilot Control Room release label is missing.");
assert(app.includes("Pilot Cutover Decision Room"), "Production pilot should include Pilot Cutover Decision Room.");
assert(app.includes("Production Rollback Drill"), "Production pilot should include Production Rollback Drill.");
assert(app.includes("Staging Smoke Test Board"), "Production pilot should include Staging Smoke Test Board.");
assert(app.includes("Audit Trail Export Console"), "Production pilot should include Audit Trail Export Console.");
assert(app.includes("Auth And Roles Readiness Gate"), "Production pilot should include Auth And Roles Readiness Gate.");
assert(app.includes("Backend Data Model Blueprint"), "Production pilot should include Backend Data Model Blueprint.");
assert(app.includes("Multi-Country Launch Readiness"), "Production pilot should include Multi-Country Launch Readiness.");
assert(app.includes("Tenant Onboarding Evidence Vault"), "Production pilot should include Tenant Onboarding Evidence Vault.");
assert(app.includes("Production Backend Bridge"), "Production pilot should include Production Backend Bridge.");
assert(app.includes("renderCommandProductionPilotControlRoomPreview"), "app.js is missing the Production Pilot Control Room render path.");
assert(app.includes("${renderCommandProductionPilotControlRoomPreview(model, autopilot)}"), "Command Center is missing the Production Pilot Control Room preview call.");
assert(app.includes("buildCommandProductionPilotControlRoom"), "app.js is missing the Production Pilot Control Room model.");
assert(app.includes('action === "copy-command-production-pilot-control-room"'), "app.js is missing the Production Pilot Control Room copy action.");
assert(app.includes("First Launch Go/No-Go Room"), "First Launch Go/No-Go Room release label is missing.");
assert(app.includes("Tenant Acceptance Signoff"), "First launch should include Tenant Acceptance Signoff.");
assert(app.includes("Billing And Invoice Cutover"), "First launch should include Billing And Invoice Cutover.");
assert(app.includes("Support SLA Launch Desk"), "First launch should include Support SLA Launch Desk.");
assert(app.includes("Monitoring And Backup Watch"), "First launch should include Monitoring And Backup Watch.");
assert(app.includes("Production Auth Activation Room"), "First launch should include Production Auth Activation Room.");
assert(app.includes("Production Data Migration Receipt"), "First launch should include Production Data Migration Receipt.");
assert(app.includes("Paid Pilot Readiness Gate"), "First launch should include Paid Pilot Readiness Gate.");
assert(app.includes("First Production Tenant Dry Run"), "First launch should include First Production Tenant Dry Run.");
assert(app.includes("Backend Repository Opening Pack"), "First launch should include Backend Repository Opening Pack.");
assert(app.includes("renderCommandFirstLaunchGoNoGoRoomPreview"), "app.js is missing the First Launch Go/No-Go Room render path.");
assert(app.includes("${renderCommandFirstLaunchGoNoGoRoomPreview(model, autopilot)}"), "Command Center is missing the First Launch Go/No-Go Room preview call.");
assert(app.includes("buildCommandFirstLaunchGoNoGoRoom"), "app.js is missing the First Launch Go/No-Go Room model.");
assert(app.includes('action === "copy-command-first-launch-go-no-go-room"'), "app.js is missing the First Launch Go/No-Go Room copy action.");
assert(app.includes("Live Pilot Operating Loop"), "Live Pilot Operating Loop release label is missing.");
assert(app.includes("Country Rollout Prep Gate"), "Live pilot loop should include Country Rollout Prep Gate.");
assert(app.includes("Expansion Readiness Gate"), "Live pilot loop should include Expansion Readiness Gate.");
assert(app.includes("Executive Sponsor Signal Pack"), "Live pilot loop should include Executive Sponsor Signal Pack.");
assert(app.includes("Adoption Friction Radar"), "Live pilot loop should include Adoption Friction Radar.");
assert(app.includes("Production Incident Calm Desk"), "Live pilot loop should include Production Incident Calm Desk.");
assert(app.includes("Customer Support Pulse"), "Live pilot loop should include Customer Support Pulse.");
assert(app.includes("First Live Outcome Receipt"), "Live pilot loop should include First Live Outcome Receipt.");
assert(app.includes("Day-One Production Watch"), "Live pilot loop should include Day-One Production Watch.");
assert(app.includes("Production Pilot Launch Minutes"), "Live pilot loop should include Production Pilot Launch Minutes.");
assert(app.includes("renderCommandLivePilotOperatingLoopPreview"), "app.js is missing the Live Pilot Operating Loop render path.");
assert(app.includes("${renderCommandLivePilotOperatingLoopPreview(model, autopilot)}"), "Command Center is missing the Live Pilot Operating Loop preview call.");
assert(app.includes("buildCommandLivePilotOperatingLoop"), "app.js is missing the Live Pilot Operating Loop model.");
assert(app.includes('action === "copy-command-live-pilot-operating-loop"'), "app.js is missing the Live Pilot Operating Loop copy action.");
assert(app.includes("Production SaaS Readiness Control Room"), "Production SaaS Readiness Control Room release label is missing.");
assert(app.includes("Tenant Data Boundary Audit"), "Production SaaS readiness should include Tenant Data Boundary Audit.");
assert(app.includes("Localization Fit Review"), "Production SaaS readiness should include Localization Fit Review.");
assert(app.includes("Billing Reconciliation Desk"), "Production SaaS readiness should include Billing Reconciliation Desk.");
assert(app.includes("Support Scale Playbook"), "Production SaaS readiness should include Support Scale Playbook.");
assert(app.includes("Backup Restore Proof Room"), "Production SaaS readiness should include Backup Restore Proof Room.");
assert(app.includes("Security Review Evidence Pack"), "Production SaaS readiness should include Security Review Evidence Pack.");
assert(app.includes("Production SaaS Readiness Seal"), "Production SaaS readiness should include Production SaaS Readiness Seal.");
assert(app.includes("Second Account Launch Rehearsal"), "Production SaaS readiness should include Second Account Launch Rehearsal.");
assert(app.includes("Pilot Renewal Confidence Review"), "Production SaaS readiness should include Pilot Renewal Confidence Review.");
assert(app.includes("renderCommandProductionSaasReadinessControlRoomPreview"), "app.js is missing the Production SaaS Readiness Control Room render path.");
assert(app.includes("${renderCommandProductionSaasReadinessControlRoomPreview(model, autopilot)}"), "Command Center is missing the Production SaaS Readiness Control Room preview call.");
assert(app.includes("buildCommandProductionSaasReadinessControlRoom"), "app.js is missing the Production SaaS Readiness Control Room model.");
assert(app.includes('action === "copy-command-production-saas-readiness-control-room"'), "app.js is missing the Production SaaS Readiness Control Room copy action.");
assert(app.includes("SaaS Tenant Scale Control Room"), "SaaS Tenant Scale Control Room release label is missing.");
assert(app.includes("Production Expansion Decision Pack"), "SaaS tenant scale should include Production Expansion Decision Pack.");
assert(app.includes("Tenant Health SLA Board"), "SaaS tenant scale should include Tenant Health SLA Board.");
assert(app.includes("Security Access Review Cycle"), "SaaS tenant scale should include Security Access Review Cycle.");
assert(app.includes("Support Knowledge Ops"), "SaaS tenant scale should include Support Knowledge Ops.");
assert(app.includes("Multi-Tenant Billing Ledger"), "SaaS tenant scale should include Multi-Tenant Billing Ledger.");
assert(app.includes("Customer Admin Self-Service"), "SaaS tenant scale should include Customer Admin Self-Service.");
assert(app.includes("Production Launch Evidence Vault"), "SaaS tenant scale should include Production Launch Evidence Vault.");
assert(app.includes("SaaS Tenant Admin Console"), "SaaS tenant scale should include SaaS Tenant Admin Console.");
assert(app.includes("Second Account Import Handoff"), "SaaS tenant scale should include Second Account Import Handoff.");
assert(app.includes("renderCommandSaasTenantScaleControlRoomPreview"), "app.js is missing the SaaS Tenant Scale Control Room render path.");
assert(app.includes("${renderCommandSaasTenantScaleControlRoomPreview(model, autopilot)}"), "Command Center is missing the SaaS Tenant Scale Control Room preview call.");
assert(app.includes("buildCommandSaasTenantScaleControlRoom"), "app.js is missing the SaaS Tenant Scale Control Room model.");
assert(app.includes('action === "copy-command-saas-tenant-scale-control-room"'), "app.js is missing the SaaS Tenant Scale Control Room copy action.");
assert(app.includes("Customer Success Scale Nerve Center"), "Customer Success Scale Nerve Center release label is missing.");
assert(app.includes("Multi-Country Launch Readiness Board"), "Customer success scale should include Multi-Country Launch Readiness Board.");
assert(app.includes("Admin Adoption Control Loop"), "Customer success scale should include Admin Adoption Control Loop.");
assert(app.includes("Support Risk Early Warning"), "Customer success scale should include Support Risk Early Warning.");
assert(app.includes("Tenant Expansion Signal Map"), "Customer success scale should include Tenant Expansion Signal Map.");
assert(app.includes("Customer Success Renewal Brief"), "Customer success scale should include Customer Success Renewal Brief.");
assert(app.includes("Pilot Account Health Radar"), "Customer success scale should include Pilot Account Health Radar.");
assert(app.includes("Multi-Tenant Release Governance"), "Customer success scale should include Multi-Tenant Release Governance.");
assert(app.includes("Customer Success Portfolio View"), "Customer success scale should include Customer Success Portfolio View.");
assert(app.includes("Scale Launch Evidence Digest"), "Customer success scale should include Scale Launch Evidence Digest.");
assert(app.includes("renderCommandCustomerSuccessScaleNerveCenterPreview"), "app.js is missing the Customer Success Scale Nerve Center render path.");
assert(app.includes("${renderCommandCustomerSuccessScaleNerveCenterPreview(model, autopilot)}"), "Command Center is missing the Customer Success Scale Nerve Center preview call.");
assert(app.includes("buildCommandCustomerSuccessScaleNerveCenter"), "app.js is missing the Customer Success Scale Nerve Center model.");
assert(app.includes('action === "copy-command-customer-success-scale-nerve-center"'), "app.js is missing the Customer Success Scale Nerve Center copy action.");
assert(app.includes("Customer Network Learning Council"), "Customer Network Learning Council release label is missing.");
assert(app.includes("Tenant approval"), "Customer Network Learning Council should include the tenant approval stage.");
assert(app.includes("Anonymization gate"), "Customer Network Learning Council should include the anonymization gate.");
assert(app.includes("Council decision"), "Customer Network Learning Council should include the council decision stage.");
assert(app.includes("Benefit return"), "Customer Network Learning Council should include the benefit return stage.");
assert(app.includes("buildCommandCustomerNetworkLearningCouncil"), "app.js is missing the Customer Network Learning Council model.");
assert(app.includes("renderCommandCustomerNetworkLearningCouncilPreview"), "app.js is missing the Customer Network Learning Council render path.");
assert(app.includes("${renderCommandCustomerNetworkLearningCouncilPreview(model, autopilot)}"), "Command Center is missing the Customer Network Learning Council preview call.");
assert(app.includes('action === "copy-command-customer-network-learning-council"'), "app.js is missing the Customer Network Learning Council copy action.");
assert(app.includes("Enterprise Control Plane Blueprint"), "Enterprise Control Plane Blueprint release label is missing.");
assert(app.includes("Identity and access"), "Enterprise Control Plane Blueprint should include Identity and access.");
assert(app.includes("Tenant data plane"), "Enterprise Control Plane Blueprint should include Tenant data plane.");
assert(app.includes("Billing access gate"), "Enterprise Control Plane Blueprint should include Billing access gate.");
assert(app.includes("Support SLA"), "Enterprise Control Plane Blueprint should include Support SLA.");
assert(app.includes("Audit evidence trail"), "Enterprise Control Plane Blueprint should include Audit evidence trail.");
assert(app.includes("Rollout control"), "Enterprise Control Plane Blueprint should include Rollout control.");
assert(app.includes("buildCommandEnterpriseControlPlaneBlueprint"), "app.js is missing the Enterprise Control Plane Blueprint model.");
assert(app.includes("renderCommandEnterpriseControlPlaneBlueprintPreview"), "app.js is missing the Enterprise Control Plane Blueprint render path.");
assert(app.includes("${renderCommandEnterpriseControlPlaneBlueprintPreview(model, autopilot)}"), "Command Center is missing the Enterprise Control Plane Blueprint preview call.");
assert(app.includes('action === "copy-command-enterprise-control-plane-blueprint"'), "app.js is missing the Enterprise Control Plane Blueprint copy action.");
assert(app.includes("Role-Based Home Console"), "Role-Based Home Console release label is missing.");
assert(app.includes("Admin"), "Role-Based Home Console should include the Admin role.");
assert(app.includes("Commercial"), "Role-Based Home Console should include the Commercial role.");
assert(app.includes("Operations"), "Role-Based Home Console should include the Operations role.");
assert(app.includes("Management"), "Role-Based Home Console should include the Management role.");
assert(app.includes("Governance"), "Role-Based Home Console should include the Governance role.");
assert(app.includes("buildCommandRoleBasedHomeConsole"), "app.js is missing the Role-Based Home Console model.");
assert(app.includes("renderCommandRoleBasedHomeConsolePreview"), "app.js is missing the Role-Based Home Console render path.");
assert(app.includes("${renderCommandRoleBasedHomeConsolePreview(model, autopilot)}"), "Command Center is missing the Role-Based Home Console preview call.");
assert(app.includes('action === "copy-command-role-based-home-console"'), "app.js is missing the Role-Based Home Console copy action.");
assert(app.includes("Customer Learning Sandbox"), "Customer Learning Sandbox release label is missing.");
assert(app.includes("Adoption recovery"), "Customer Learning Sandbox should include Adoption recovery.");
assert(app.includes("Renewal confidence"), "Customer Learning Sandbox should include Renewal confidence.");
assert(app.includes("Support escalation"), "Customer Learning Sandbox should include Support escalation.");
assert(app.includes("Bid decision posture"), "Customer Learning Sandbox should include Bid decision posture.");
assert(app.includes("Governance evidence"), "Customer Learning Sandbox should include Governance evidence.");
assert(app.includes("buildCommandCustomerLearningSandbox"), "app.js is missing the Customer Learning Sandbox model.");
assert(app.includes("renderCommandCustomerLearningSandboxPreview"), "app.js is missing the Customer Learning Sandbox render path.");
assert(app.includes("${renderCommandCustomerLearningSandboxPreview(model, autopilot)}"), "Command Center is missing the Customer Learning Sandbox preview call.");
assert(app.includes('action === "copy-command-customer-learning-sandbox"'), "app.js is missing the Customer Learning Sandbox copy action.");
assert(app.includes("Private Backend Issue Wave"), "Private Backend Issue Wave release label is missing.");
assert(app.includes("Private repo foundation"), "Private Backend Issue Wave should include the private repo foundation issue.");
assert(app.includes("Tenant data model"), "Private Backend Issue Wave should include the tenant data model issue.");
assert(app.includes("Auth and access rails"), "Private Backend Issue Wave should include auth and access rails.");
assert(app.includes("Billing access gate"), "Private Backend Issue Wave should include the billing access gate.");
assert(app.includes("Support SLA and audit"), "Private Backend Issue Wave should include support SLA and audit.");
assert(app.includes("Staging proof and rollback"), "Private Backend Issue Wave should include staging proof and rollback.");
assert(app.includes("buildCommandPrivateBackendIssueWave"), "app.js is missing the Private Backend Issue Wave model.");
assert(app.includes("renderCommandPrivateBackendIssueWavePreview"), "app.js is missing the Private Backend Issue Wave render path.");
assert(app.includes("${renderCommandPrivateBackendIssueWavePreview(model, autopilot)}"), "Command Center is missing the Private Backend Issue Wave preview call.");
assert(app.includes('action === "copy-command-private-backend-issue-wave"'), "app.js is missing the Private Backend Issue Wave copy action.");
assert(app.includes("Role Access Template Pack"), "Role Access Template Pack release label is missing.");
assert(app.includes("Admin template"), "Role Access Template Pack should include the Admin template.");
assert(app.includes("Commercial template"), "Role Access Template Pack should include the Commercial template.");
assert(app.includes("Operations template"), "Role Access Template Pack should include the Operations template.");
assert(app.includes("Management template"), "Role Access Template Pack should include the Management template.");
assert(app.includes("Governance template"), "Role Access Template Pack should include the Governance template.");
assert(app.includes("Support template"), "Role Access Template Pack should include the Support template.");
assert(app.includes("buildCommandRoleAccessTemplatePack"), "app.js is missing the Role Access Template Pack model.");
assert(app.includes("renderCommandRoleAccessTemplatePackPreview"), "app.js is missing the Role Access Template Pack render path.");
assert(app.includes("${renderCommandRoleAccessTemplatePackPreview(model, autopilot)}"), "Command Center is missing the Role Access Template Pack preview call.");
assert(app.includes('action === "copy-command-role-access-template-pack"'), "app.js is missing the Role Access Template Pack copy action.");
assert(app.includes("Sandbox Graduation Gate"), "Sandbox Graduation Gate release label is missing.");
assert(app.includes("Graduate to approval"), "Sandbox Graduation Gate should include the graduate decision lane.");
assert(app.includes("Keep tenant-local"), "Sandbox Graduation Gate should include the tenant-local decision lane.");
assert(app.includes("Return to proof repair"), "Sandbox Graduation Gate should include the proof-repair decision lane.");
assert(app.includes("Retire safely"), "Sandbox Graduation Gate should include the retirement decision lane.");
assert(app.includes("Adoption recovery"), "Sandbox Graduation Gate should include Adoption recovery.");
assert(app.includes("buildCommandSandboxGraduationGate"), "app.js is missing the Sandbox Graduation Gate model.");
assert(app.includes("renderCommandSandboxGraduationGatePreview"), "app.js is missing the Sandbox Graduation Gate render path.");
assert(app.includes("${renderCommandSandboxGraduationGatePreview(model, autopilot)}"), "Command Center is missing the Sandbox Graduation Gate preview call.");
assert(app.includes('action === "copy-command-sandbox-graduation-gate"'), "app.js is missing the Sandbox Graduation Gate copy action.");
assert(app.includes("Staging Proof Sprint Board"), "Staging Proof Sprint Board release label is missing.");
assert(app.includes("Stage smoke"), "Staging Proof Sprint Board should include the stage smoke lane.");
assert(app.includes("Prove rollback"), "Staging Proof Sprint Board should include the rollback proof lane.");
assert(app.includes("Capture evidence"), "Staging Proof Sprint Board should include the evidence capture lane.");
assert(app.includes("Hold blockers"), "Staging Proof Sprint Board should include the blocker hold lane.");
assert(app.includes("Login and role access"), "Staging Proof Sprint Board should include the login and role smoke check.");
assert(app.includes("buildCommandStagingProofSprintBoard"), "app.js is missing the Staging Proof Sprint Board model.");
assert(app.includes("renderCommandStagingProofSprintBoardPreview"), "app.js is missing the Staging Proof Sprint Board render path.");
assert(app.includes("${renderCommandStagingProofSprintBoardPreview(model, autopilot)}"), "Command Center is missing the Staging Proof Sprint Board preview call.");
assert(app.includes('action === "copy-command-staging-proof-sprint-board"'), "app.js is missing the Staging Proof Sprint Board copy action.");
assert(app.includes("Tenant Invite Workflow"), "Tenant Invite Workflow release label is missing.");
assert(app.includes("Prepare invite"), "Tenant Invite Workflow should include the prepare invite lane.");
assert(app.includes("Grant by role"), "Tenant Invite Workflow should include the grant-by-role lane.");
assert(app.includes("Hold or repair"), "Tenant Invite Workflow should include the hold or repair lane.");
assert(app.includes("Revoke and audit"), "Tenant Invite Workflow should include the revoke and audit lane.");
assert(app.includes("Tenant admin"), "Tenant Invite Workflow should include the tenant admin invite card.");
assert(app.includes("buildCommandTenantInviteWorkflow"), "app.js is missing the Tenant Invite Workflow model.");
assert(app.includes("renderCommandTenantInviteWorkflowPreview"), "app.js is missing the Tenant Invite Workflow render path.");
assert(app.includes("${renderCommandTenantInviteWorkflowPreview(model, autopilot)}"), "Command Center is missing the Tenant Invite Workflow preview call.");
assert(app.includes('action === "copy-command-tenant-invite-workflow"'), "app.js is missing the Tenant Invite Workflow copy action.");
assert(app.includes("Learning Rollback Console"), "Learning Rollback Console release label is missing.");
assert(app.includes("Watch live guidance"), "Learning Rollback Console should include the watch live guidance lane.");
assert(app.includes("Review with owner"), "Learning Rollback Console should include the owner review lane.");
assert(app.includes("Rollback safely"), "Learning Rollback Console should include the rollback safety lane.");
assert(app.includes("Retire or keep"), "Learning Rollback Console should include the retire or keep lane.");
assert(app.includes("Tenant access guidance"), "Learning Rollback Console should include tenant access guidance.");
assert(app.includes("buildCommandLearningRollbackConsole"), "app.js is missing the Learning Rollback Console model.");
assert(app.includes("renderCommandLearningRollbackConsolePreview"), "app.js is missing the Learning Rollback Console render path.");
assert(app.includes("${renderCommandLearningRollbackConsolePreview(model, autopilot)}"), "Command Center is missing the Learning Rollback Console preview call.");
assert(app.includes('action === "copy-command-learning-rollback-console"'), "app.js is missing the Learning Rollback Console copy action.");
assert(app.includes("Pilot Signoff Evidence Pack"), "Pilot Signoff Evidence Pack release label is missing.");
assert(app.includes("Assemble evidence"), "Pilot Signoff Evidence Pack should include the assemble evidence lane.");
assert(app.includes("Collect signoffs"), "Pilot Signoff Evidence Pack should include the collect signoffs lane.");
assert(app.includes("Hold exceptions"), "Pilot Signoff Evidence Pack should include the hold exceptions lane.");
assert(app.includes("Publish decision"), "Pilot Signoff Evidence Pack should include the publish decision lane.");
assert(app.includes("Sponsor signoff"), "Pilot Signoff Evidence Pack should include sponsor signoff.");
assert(app.includes("Billing signoff"), "Pilot Signoff Evidence Pack should include billing signoff.");
assert(app.includes("buildCommandPilotSignoffEvidencePack"), "app.js is missing the Pilot Signoff Evidence Pack model.");
assert(app.includes("renderCommandPilotSignoffEvidencePackPreview"), "app.js is missing the Pilot Signoff Evidence Pack render path.");
assert(app.includes("${renderCommandPilotSignoffEvidencePackPreview(model, autopilot)}"), "Command Center is missing the Pilot Signoff Evidence Pack preview call.");
assert(app.includes('action === "copy-command-pilot-signoff-evidence-pack"'), "app.js is missing the Pilot Signoff Evidence Pack copy action.");
assert(app.includes("First Tenant Admin Console"), "First Tenant Admin Console release label is missing.");
assert(app.includes("Open tenant admin"), "First Tenant Admin Console should include the open tenant admin lane.");
assert(app.includes("Confirm roles"), "First Tenant Admin Console should include the confirm roles lane.");
assert(app.includes("Check billing"), "First Tenant Admin Console should include the check billing lane.");
assert(app.includes("Export audit"), "First Tenant Admin Console should include the export audit lane.");
assert(app.includes("Users and seats"), "First Tenant Admin Console should include users and seats.");
assert(app.includes("Audit export"), "First Tenant Admin Console should include audit export.");
assert(app.includes("buildCommandFirstTenantAdminConsole"), "app.js is missing the First Tenant Admin Console model.");
assert(app.includes("renderCommandFirstTenantAdminConsolePreview"), "app.js is missing the First Tenant Admin Console render path.");
assert(app.includes("${renderCommandFirstTenantAdminConsolePreview(model, autopilot)}"), "Command Center is missing the First Tenant Admin Console preview call.");
assert(app.includes('action === "copy-command-first-tenant-admin-console"'), "app.js is missing the First Tenant Admin Console copy action.");
assert(app.includes("Live Learning Safety Monitor"), "Live Learning Safety Monitor release label is missing.");
assert(app.includes("Watch live learning"), "Live Learning Safety Monitor should include the watch live learning lane.");
assert(app.includes("Catch drift"), "Live Learning Safety Monitor should include the catch drift lane.");
assert(app.includes("Hold weak outcomes"), "Live Learning Safety Monitor should include the hold weak outcomes lane.");
assert(app.includes("Approve reuse"), "Live Learning Safety Monitor should include the approve reuse lane.");
assert(app.includes("Guidance drift"), "Live Learning Safety Monitor should include guidance drift.");
assert(app.includes("Reuse decision"), "Live Learning Safety Monitor should include reuse decision.");
assert(app.includes("buildCommandLiveLearningSafetyMonitor"), "app.js is missing the Live Learning Safety Monitor model.");
assert(app.includes("renderCommandLiveLearningSafetyMonitorPreview"), "app.js is missing the Live Learning Safety Monitor render path.");
assert(app.includes("${renderCommandLiveLearningSafetyMonitorPreview(model, autopilot)}"), "Command Center is missing the Live Learning Safety Monitor preview call.");
assert(app.includes('action === "copy-command-live-learning-safety-monitor"'), "app.js is missing the Live Learning Safety Monitor copy action.");
assert(app.includes("Pilot Launch Decision Room"), "Pilot Launch Decision Room release label is missing.");
assert(app.includes("Go decision"), "Pilot Launch Decision Room should include the go decision lane.");
assert(app.includes("Hold decision"), "Pilot Launch Decision Room should include the hold decision lane.");
assert(app.includes("Repair path"), "Pilot Launch Decision Room should include the repair path lane.");
assert(app.includes("Rollback option"), "Pilot Launch Decision Room should include the rollback option lane.");
assert(app.includes("No-go"), "Pilot Launch Decision Room should include no-go decisioning.");
assert(app.includes("Launch owner"), "Pilot Launch Decision Room should include launch owner decisioning.");
assert(app.includes("buildCommandPilotLaunchDecisionRoom"), "app.js is missing the Pilot Launch Decision Room model.");
assert(app.includes("renderCommandPilotLaunchDecisionRoomPreview"), "app.js is missing the Pilot Launch Decision Room render path.");
assert(app.includes("${renderCommandPilotLaunchDecisionRoomPreview(model, autopilot)}"), "Command Center is missing the Pilot Launch Decision Room preview call.");
assert(app.includes('action === "copy-command-pilot-launch-decision-room"'), "app.js is missing the Pilot Launch Decision Room copy action.");
assert(app.includes("Tenant Launch Day Runbook"), "Tenant Launch Day Runbook release label is missing.");
assert(app.includes("Access check"), "Tenant Launch Day Runbook should include the access check lane.");
assert(app.includes("Support watch"), "Tenant Launch Day Runbook should include the support watch lane.");
assert(app.includes("Billing proof"), "Tenant Launch Day Runbook should include billing proof.");
assert(app.includes("Audit export"), "Tenant Launch Day Runbook should include audit export.");
assert(app.includes("Open workspace"), "Tenant Launch Day Runbook should include the open workspace step.");
assert(app.includes("First review booked"), "Tenant Launch Day Runbook should include the first review booked step.");
assert(app.includes("buildCommandTenantLaunchDayRunbook"), "app.js is missing the Tenant Launch Day Runbook model.");
assert(app.includes("renderCommandTenantLaunchDayRunbookPreview"), "app.js is missing the Tenant Launch Day Runbook render path.");
assert(app.includes("${renderCommandTenantLaunchDayRunbookPreview(model, autopilot)}"), "Command Center is missing the Tenant Launch Day Runbook preview call.");
assert(app.includes('action === "copy-command-tenant-launch-day-runbook"'), "app.js is missing the Tenant Launch Day Runbook copy action.");
assert(app.includes("Learning Release Approval Room"), "Learning Release Approval Room release label is missing.");
assert(app.includes("Approve release"), "Learning Release Approval Room should include the approve release lane.");
assert(app.includes("Keep tenant-only"), "Learning Release Approval Room should include the tenant-only lane.");
assert(app.includes("Retune lesson"), "Learning Release Approval Room should include the retune lane.");
assert(app.includes("Retire safely"), "Learning Release Approval Room should include the retire lane.");
assert(app.includes("Outcome proof"), "Learning Release Approval Room should include outcome proof approval.");
assert(app.includes("Release receipt"), "Learning Release Approval Room should include release receipt proof.");
assert(app.includes("buildCommandLearningReleaseApprovalRoom"), "app.js is missing the Learning Release Approval Room model.");
assert(app.includes("renderCommandLearningReleaseApprovalRoomPreview"), "app.js is missing the Learning Release Approval Room render path.");
assert(app.includes("${renderCommandLearningReleaseApprovalRoomPreview(model, autopilot)}"), "Command Center is missing the Learning Release Approval Room preview call.");
assert(app.includes('action === "copy-command-learning-release-approval-room"'), "app.js is missing the Learning Release Approval Room copy action.");
assert(app.includes("First Pilot Success Pulse"), "First Pilot Success Pulse release label is missing.");
assert(app.includes("Adoption movement"), "First Pilot Success Pulse should include adoption movement.");
assert(app.includes("Sponsor response"), "First Pilot Success Pulse should include sponsor response.");
assert(app.includes("Support calm"), "First Pilot Success Pulse should include support calm.");
assert(app.includes("Proof quality"), "First Pilot Success Pulse should include proof quality.");
assert(app.includes("Commercial next"), "First Pilot Success Pulse should include commercial next signal.");
assert(app.includes("Next review booked"), "First Pilot Success Pulse should include next review receipt.");
assert(app.includes("buildCommandFirstPilotSuccessPulse"), "app.js is missing the First Pilot Success Pulse model.");
assert(app.includes("renderCommandFirstPilotSuccessPulsePreview"), "app.js is missing the First Pilot Success Pulse render path.");
assert(app.includes("${renderCommandFirstPilotSuccessPulsePreview(model, autopilot)}"), "Command Center is missing the First Pilot Success Pulse preview call.");
assert(app.includes('action === "copy-command-first-pilot-success-pulse"'), "app.js is missing the First Pilot Success Pulse copy action.");
assert(app.includes("Tenant Day-One Evidence Export"), "Tenant Day-One Evidence Export release label is missing.");
assert(app.includes("Launch screenshots"), "Tenant Day-One Evidence Export should include launch screenshots.");
assert(app.includes("Access checks"), "Tenant Day-One Evidence Export should include access checks.");
assert(app.includes("Support notes"), "Tenant Day-One Evidence Export should include support notes.");
assert(app.includes("Billing proof"), "Tenant Day-One Evidence Export should include billing proof.");
assert(app.includes("First movement"), "Tenant Day-One Evidence Export should include first movement.");
assert(app.includes("Audit receipts"), "Tenant Day-One Evidence Export should include audit receipts.");
assert(app.includes("Sponsor handoff"), "Tenant Day-One Evidence Export should include sponsor handoff.");
assert(app.includes("buildCommandTenantDayOneEvidenceExport"), "app.js is missing the Tenant Day-One Evidence Export model.");
assert(app.includes("renderCommandTenantDayOneEvidenceExportPreview"), "app.js is missing the Tenant Day-One Evidence Export render path.");
assert(app.includes("${renderCommandTenantDayOneEvidenceExportPreview(model, autopilot)}"), "Command Center is missing the Tenant Day-One Evidence Export preview call.");
assert(app.includes('action === "copy-command-tenant-day-one-evidence-export"'), "app.js is missing the Tenant Day-One Evidence Export copy action.");
assert(app.includes("Guidance Reuse Ledger"), "Guidance Reuse Ledger release label is missing.");
assert(app.includes("Approved lessons"), "Guidance Reuse Ledger should include approved lessons.");
assert(app.includes("Influence paths"), "Guidance Reuse Ledger should include influence paths.");
assert(app.includes("Outcome proof"), "Guidance Reuse Ledger should include outcome proof.");
assert(app.includes("Rollback proof"), "Guidance Reuse Ledger should include rollback proof.");
assert(app.includes("Reuse boundary"), "Guidance Reuse Ledger should include reuse boundary.");
assert(app.includes("Tenant-only hold"), "Guidance Reuse Ledger should include tenant-only hold.");
assert(app.includes("buildCommandGuidanceReuseLedger"), "app.js is missing the Guidance Reuse Ledger model.");
assert(app.includes("renderCommandGuidanceReuseLedgerPreview"), "app.js is missing the Guidance Reuse Ledger render path.");
assert(app.includes("${renderCommandGuidanceReuseLedgerPreview(model, autopilot)}"), "Command Center is missing the Guidance Reuse Ledger preview call.");
assert(app.includes('action === "copy-command-guidance-reuse-ledger"'), "app.js is missing the Guidance Reuse Ledger copy action.");
assert(app.includes("Pilot Renewal Signal Room"), "Pilot Renewal Signal Room release label is missing.");
assert(app.includes("Renewal confidence"), "Pilot Renewal Signal Room should include renewal confidence.");
assert(app.includes("Expansion signal"), "Pilot Renewal Signal Room should include expansion signal.");
assert(app.includes("Support calm"), "Pilot Renewal Signal Room should include support calm.");
assert(app.includes("Billing trust"), "Pilot Renewal Signal Room should include billing trust.");
assert(app.includes("Proof momentum"), "Pilot Renewal Signal Room should include proof momentum.");
assert(app.includes("Renewal ask"), "Pilot Renewal Signal Room should include the renewal ask lane.");
assert(app.includes("buildCommandPilotRenewalSignalRoom"), "app.js is missing the Pilot Renewal Signal Room model.");
assert(app.includes("renderCommandPilotRenewalSignalRoomPreview"), "app.js is missing the Pilot Renewal Signal Room render path.");
assert(app.includes("${renderCommandPilotRenewalSignalRoomPreview(model, autopilot)}"), "Command Center is missing the Pilot Renewal Signal Room preview call.");
assert(app.includes('action === "copy-command-pilot-renewal-signal-room"'), "app.js is missing the Pilot Renewal Signal Room copy action.");
assert(app.includes("Tenant Sponsor Review Pack"), "Tenant Sponsor Review Pack release label is missing.");
assert(app.includes("Sponsor readiness"), "Tenant Sponsor Review Pack should include sponsor readiness.");
assert(app.includes("Proof clarity"), "Tenant Sponsor Review Pack should include proof clarity.");
assert(app.includes("Question coverage"), "Tenant Sponsor Review Pack should include question coverage.");
assert(app.includes("Decision path"), "Tenant Sponsor Review Pack should include decision path.");
assert(app.includes("Review calm"), "Tenant Sponsor Review Pack should include review calm.");
assert(app.includes("Sponsor questions"), "Tenant Sponsor Review Pack should include sponsor questions.");
assert(app.includes("buildCommandTenantSponsorReviewPack"), "app.js is missing the Tenant Sponsor Review Pack model.");
assert(app.includes("renderCommandTenantSponsorReviewPackPreview"), "app.js is missing the Tenant Sponsor Review Pack render path.");
assert(app.includes("${renderCommandTenantSponsorReviewPackPreview(model, autopilot)}"), "Command Center is missing the Tenant Sponsor Review Pack preview call.");
assert(app.includes('action === "copy-command-tenant-sponsor-review-pack"'), "app.js is missing the Tenant Sponsor Review Pack copy action.");
assert(app.includes("Reuse Outcome Confidence Room"), "Reuse Outcome Confidence Room release label is missing.");
assert(app.includes("Outcome confidence"), "Reuse Outcome Confidence Room should include outcome confidence.");
assert(app.includes("Sponsor fit"), "Reuse Outcome Confidence Room should include sponsor fit.");
assert(app.includes("Support safety"), "Reuse Outcome Confidence Room should include support safety.");
assert(app.includes("Rollback confidence"), "Reuse Outcome Confidence Room should include rollback confidence.");
assert(app.includes("Tenant boundary"), "Reuse Outcome Confidence Room should include tenant boundary.");
assert(app.includes("Reuse decision"), "Reuse Outcome Confidence Room should include the reuse decision lane.");
assert(app.includes("buildCommandReuseOutcomeConfidenceRoom"), "app.js is missing the Reuse Outcome Confidence Room model.");
assert(app.includes("renderCommandReuseOutcomeConfidenceRoomPreview"), "app.js is missing the Reuse Outcome Confidence Room render path.");
assert(app.includes("${renderCommandReuseOutcomeConfidenceRoomPreview(model, autopilot)}"), "Command Center is missing the Reuse Outcome Confidence Room preview call.");
assert(app.includes('action === "copy-command-reuse-outcome-confidence-room"'), "app.js is missing the Reuse Outcome Confidence Room copy action.");
assert(app.includes("Expansion Scope Decision Desk"), "Expansion Scope Decision Desk release label is missing.");
assert(app.includes("Pilot proof"), "Expansion Scope Decision Desk should include pilot proof.");
assert(app.includes("Role demand"), "Expansion Scope Decision Desk should include role demand.");
assert(app.includes("Country fit"), "Expansion Scope Decision Desk should include country fit.");
assert(app.includes("Billing trust"), "Expansion Scope Decision Desk should include billing trust.");
assert(app.includes("Support calm"), "Expansion Scope Decision Desk should include support calm.");
assert(app.includes("Seat expansion"), "Expansion Scope Decision Desk should include seat expansion.");
assert(app.includes("buildCommandExpansionScopeDecisionDesk"), "app.js is missing the Expansion Scope Decision Desk model.");
assert(app.includes("renderCommandExpansionScopeDecisionDeskPreview"), "app.js is missing the Expansion Scope Decision Desk render path.");
assert(app.includes("${renderCommandExpansionScopeDecisionDeskPreview(model, autopilot)}"), "Command Center is missing the Expansion Scope Decision Desk preview call.");
assert(app.includes('action === "copy-command-expansion-scope-decision-desk"'), "app.js is missing the Expansion Scope Decision Desk copy action.");
assert(app.includes("Sponsor Expansion Proposal Pack"), "Sponsor Expansion Proposal Pack release label is missing.");
assert(app.includes("Sponsor ask"), "Sponsor Expansion Proposal Pack should include sponsor ask.");
assert(app.includes("Proof story"), "Sponsor Expansion Proposal Pack should include proof story.");
assert(app.includes("Scope offer"), "Sponsor Expansion Proposal Pack should include scope offer.");
assert(app.includes("Commercial terms"), "Sponsor Expansion Proposal Pack should include commercial terms.");
assert(app.includes("Support guardrails"), "Sponsor Expansion Proposal Pack should include support guardrails.");
assert(app.includes("Decision receipt"), "Sponsor Expansion Proposal Pack should include decision receipt.");
assert(app.includes("buildCommandSponsorExpansionProposalPack"), "app.js is missing the Sponsor Expansion Proposal Pack model.");
assert(app.includes("renderCommandSponsorExpansionProposalPackPreview"), "app.js is missing the Sponsor Expansion Proposal Pack render path.");
assert(app.includes("${renderCommandSponsorExpansionProposalPackPreview(model, autopilot)}"), "Command Center is missing the Sponsor Expansion Proposal Pack preview call.");
assert(app.includes('action === "copy-command-sponsor-expansion-proposal-pack"'), "app.js is missing the Sponsor Expansion Proposal Pack copy action.");
assert(app.includes("Reuse Release Decision Gate"), "Reuse Release Decision Gate release label is missing.");
assert(app.includes("Sponsor evidence"), "Reuse Release Decision Gate should include sponsor evidence.");
assert(app.includes("Support safety"), "Reuse Release Decision Gate should include support safety.");
assert(app.includes("Rollback proof"), "Reuse Release Decision Gate should include rollback proof.");
assert(app.includes("Tenant boundary"), "Reuse Release Decision Gate should include tenant boundary.");
assert(app.includes("Release decision"), "Reuse Release Decision Gate should include release decision.");
assert(app.includes("Tenant-only"), "Reuse Release Decision Gate should include tenant-only posture.");
assert(app.includes("buildCommandReuseReleaseDecisionGate"), "app.js is missing the Reuse Release Decision Gate model.");
assert(app.includes("renderCommandReuseReleaseDecisionGatePreview"), "app.js is missing the Reuse Release Decision Gate render path.");
assert(app.includes("${renderCommandReuseReleaseDecisionGatePreview(model, autopilot)}"), "Command Center is missing the Reuse Release Decision Gate preview call.");
assert(app.includes('action === "copy-command-reuse-release-decision-gate"'), "app.js is missing the Reuse Release Decision Gate copy action.");
assert(app.includes("Expansion Pilot Operating Plan"), "Expansion Pilot Operating Plan release label is missing.");
assert(app.includes("Owner plan"), "Expansion Pilot Operating Plan should include owner plan.");
assert(app.includes("Access changes"), "Expansion Pilot Operating Plan should include access changes.");
assert(app.includes("Support guardrails"), "Expansion Pilot Operating Plan should include support guardrails.");
assert(app.includes("Billing line"), "Expansion Pilot Operating Plan should include billing line.");
assert(app.includes("First review proof"), "Expansion Pilot Operating Plan should include first review proof.");
assert(app.includes("buildCommandExpansionPilotOperatingPlan"), "app.js is missing the Expansion Pilot Operating Plan model.");
assert(app.includes("renderCommandExpansionPilotOperatingPlanPreview"), "app.js is missing the Expansion Pilot Operating Plan render path.");
assert(app.includes("${renderCommandExpansionPilotOperatingPlanPreview(model, autopilot)}"), "Command Center is missing the Expansion Pilot Operating Plan preview call.");
assert(app.includes('action === "copy-command-expansion-pilot-operating-plan"'), "app.js is missing the Expansion Pilot Operating Plan copy action.");
assert(app.includes("Sponsor Decision Receipt Room"), "Sponsor Decision Receipt Room release label is missing.");
assert(app.includes("Sponsor decision"), "Sponsor Decision Receipt Room should include sponsor decision.");
assert(app.includes("Owner / date"), "Sponsor Decision Receipt Room should include owner/date.");
assert(app.includes("Proof attached"), "Sponsor Decision Receipt Room should include proof attached.");
assert(app.includes("Commercial term"), "Sponsor Decision Receipt Room should include commercial term.");
assert(app.includes("Next review"), "Sponsor Decision Receipt Room should include next review.");
assert(app.includes("Approve"), "Sponsor Decision Receipt Room should include approve.");
assert(app.includes("Edit"), "Sponsor Decision Receipt Room should include edit.");
assert(app.includes("Hold"), "Sponsor Decision Receipt Room should include hold.");
assert(app.includes("Rollback"), "Sponsor Decision Receipt Room should include rollback.");
assert(app.includes("buildCommandSponsorDecisionReceiptRoom"), "app.js is missing the Sponsor Decision Receipt Room model.");
assert(app.includes("renderCommandSponsorDecisionReceiptRoomPreview"), "app.js is missing the Sponsor Decision Receipt Room render path.");
assert(app.includes("${renderCommandSponsorDecisionReceiptRoomPreview(model, autopilot)}"), "Command Center is missing the Sponsor Decision Receipt Room preview call.");
assert(app.includes('action === "copy-command-sponsor-decision-receipt-room"'), "app.js is missing the Sponsor Decision Receipt Room copy action.");
assert(app.includes("Reusable Learning Passport"), "Reusable Learning Passport release label is missing.");
assert(app.includes("Tenant boundary"), "Reusable Learning Passport should include tenant boundary.");
assert(app.includes("Source proof"), "Reusable Learning Passport should include source proof.");
assert(app.includes("Support guardrail"), "Reusable Learning Passport should include support guardrail.");
assert(app.includes("Rollback route"), "Reusable Learning Passport should include rollback route.");
assert(app.includes("Reuse limits"), "Reusable Learning Passport should include reuse limits.");
assert(app.includes("Network reuse"), "Reusable Learning Passport should include network reuse.");
assert(app.includes("Canary"), "Reusable Learning Passport should include canary.");
assert(app.includes("Tenant-only passport"), "Reusable Learning Passport should include tenant-only passport.");
assert(app.includes("buildCommandReusableLearningPassport"), "app.js is missing the Reusable Learning Passport model.");
assert(app.includes("renderCommandReusableLearningPassportPreview"), "app.js is missing the Reusable Learning Passport render path.");
assert(app.includes("${renderCommandReusableLearningPassportPreview(model, autopilot)}"), "Command Center is missing the Reusable Learning Passport preview call.");
assert(app.includes('action === "copy-command-reusable-learning-passport"'), "app.js is missing the Reusable Learning Passport copy action.");
assert(app.includes("Expansion Pilot First Review Room"), "Expansion Pilot First Review Room release label is missing.");
assert(app.includes("First review minutes"), "Expansion Pilot First Review Room should include first review minutes.");
assert(app.includes("Outcome proof"), "Expansion Pilot First Review Room should include outcome proof.");
assert(app.includes("Support posture"), "Expansion Pilot First Review Room should include support posture.");
assert(app.includes("Billing signal"), "Expansion Pilot First Review Room should include billing signal.");
assert(app.includes("Next-scope decision"), "Expansion Pilot First Review Room should include next-scope decision.");
assert(app.includes("Expand scope"), "Expansion Pilot First Review Room should include expand scope.");
assert(app.includes("Continue pilot"), "Expansion Pilot First Review Room should include continue pilot.");
assert(app.includes("Repair first"), "Expansion Pilot First Review Room should include repair first.");
assert(app.includes("Pause expansion"), "Expansion Pilot First Review Room should include pause expansion.");
assert(app.includes("buildCommandExpansionPilotFirstReviewRoom"), "app.js is missing the Expansion Pilot First Review Room model.");
assert(app.includes("renderCommandExpansionPilotFirstReviewRoomPreview"), "app.js is missing the Expansion Pilot First Review Room render path.");
assert(app.includes("${renderCommandExpansionPilotFirstReviewRoomPreview(model, autopilot)}"), "Command Center is missing the Expansion Pilot First Review Room preview call.");
assert(app.includes('action === "copy-command-expansion-pilot-first-review-room"'), "app.js is missing the Expansion Pilot First Review Room copy action.");
assert(app.includes("Pilot Commercial Activation Ledger"), "Pilot Commercial Activation Ledger release label is missing.");
assert(app.includes("Access activation"), "Pilot Commercial Activation Ledger should include access activation.");
assert(app.includes("Billing trigger"), "Pilot Commercial Activation Ledger should include billing trigger.");
assert(app.includes("Support watch"), "Pilot Commercial Activation Ledger should include support watch.");
assert(app.includes("Proof receipt"), "Pilot Commercial Activation Ledger should include proof receipt.");
assert(app.includes("Commercial audit trail"), "Pilot Commercial Activation Ledger should include commercial audit trail.");
assert(app.includes("Activate ledger"), "Pilot Commercial Activation Ledger should include activate ledger.");
assert(app.includes("Grace watch"), "Pilot Commercial Activation Ledger should include grace watch.");
assert(app.includes("Commercial hold"), "Pilot Commercial Activation Ledger should include commercial hold.");
assert(app.includes("Rollback access"), "Pilot Commercial Activation Ledger should include rollback access.");
assert(app.includes("Audit close"), "Pilot Commercial Activation Ledger should include audit close.");
assert(app.includes("buildCommandPilotCommercialActivationLedger"), "app.js is missing the Pilot Commercial Activation Ledger model.");
assert(app.includes("renderCommandPilotCommercialActivationLedgerPreview"), "app.js is missing the Pilot Commercial Activation Ledger render path.");
assert(app.includes("${renderCommandPilotCommercialActivationLedgerPreview(model, autopilot)}"), "Command Center is missing the Pilot Commercial Activation Ledger preview call.");
assert(app.includes('action === "copy-command-pilot-commercial-activation-ledger"'), "app.js is missing the Pilot Commercial Activation Ledger copy action.");
assert(app.includes("Tenant Passport Activation Gate"), "Tenant Passport Activation Gate release label is missing.");
assert(app.includes("Tenant activation"), "Tenant Passport Activation Gate should include tenant activation.");
assert(app.includes("Canary watch"), "Tenant Passport Activation Gate should include canary watch.");
assert(app.includes("Rollback lock"), "Tenant Passport Activation Gate should include rollback lock.");
assert(app.includes("Support note"), "Tenant Passport Activation Gate should include support note.");
assert(app.includes("Outcome proof"), "Tenant Passport Activation Gate should include outcome proof.");
assert(app.includes("Activate tenant"), "Tenant Passport Activation Gate should include activate tenant.");
assert(app.includes("Canary tenant"), "Tenant Passport Activation Gate should include canary tenant.");
assert(app.includes("Tenant-only hold"), "Tenant Passport Activation Gate should include tenant-only hold.");
assert(app.includes("Proof close"), "Tenant Passport Activation Gate should include proof close.");
assert(app.includes("buildCommandTenantPassportActivationGate"), "app.js is missing the Tenant Passport Activation Gate model.");
assert(app.includes("renderCommandTenantPassportActivationGatePreview"), "app.js is missing the Tenant Passport Activation Gate render path.");
assert(app.includes("${renderCommandTenantPassportActivationGatePreview(model, autopilot)}"), "Command Center is missing the Tenant Passport Activation Gate preview call.");
assert(app.includes('action === "copy-command-tenant-passport-activation-gate"'), "app.js is missing the Tenant Passport Activation Gate copy action.");
assert(app.includes("First Expansion Outcome Watch"), "First Expansion Outcome Watch release label is missing.");
assert(app.includes("Promised proof"), "First Expansion Outcome Watch should include promised proof.");
assert(app.includes("Support load"), "First Expansion Outcome Watch should include support load.");
assert(app.includes("Billing movement"), "First Expansion Outcome Watch should include billing movement.");
assert(app.includes("Reuse passport update"), "First Expansion Outcome Watch should include reuse passport update.");
assert(app.includes("Rollback evidence"), "First Expansion Outcome Watch should include rollback evidence.");
assert(app.includes("Graduate expansion"), "First Expansion Outcome Watch should include graduate expansion.");
assert(app.includes("Watch outcome"), "First Expansion Outcome Watch should include watch outcome.");
assert(app.includes("Repair proof"), "First Expansion Outcome Watch should include repair proof.");
assert(app.includes("Rollback expansion"), "First Expansion Outcome Watch should include rollback expansion.");
assert(app.includes("Outcome close"), "First Expansion Outcome Watch should include outcome close.");
assert(app.includes("buildCommandFirstExpansionOutcomeWatch"), "app.js is missing the First Expansion Outcome Watch model.");
assert(app.includes("renderCommandFirstExpansionOutcomeWatchPreview"), "app.js is missing the First Expansion Outcome Watch render path.");
assert(app.includes("${renderCommandFirstExpansionOutcomeWatchPreview(model, autopilot)}"), "Command Center is missing the First Expansion Outcome Watch preview call.");
assert(app.includes('action === "copy-command-first-expansion-outcome-watch"'), "app.js is missing the First Expansion Outcome Watch copy action.");
assert(app.includes("Commercial Renewal Signal Room"), "Commercial Renewal Signal Room release label is missing.");
assert(app.includes("Renewal proof"), "Commercial Renewal Signal Room should include renewal proof.");
assert(app.includes("Billing confidence"), "Commercial Renewal Signal Room should include billing confidence.");
assert(app.includes("Sponsor momentum"), "Commercial Renewal Signal Room should include sponsor momentum.");
assert(app.includes("Expansion economics"), "Commercial Renewal Signal Room should include expansion economics.");
assert(app.includes("Retention risk shield"), "Commercial Renewal Signal Room should include retention risk shield.");
assert(app.includes("Renew and expand"), "Commercial Renewal Signal Room should include renew and expand.");
assert(app.includes("Renew controlled"), "Commercial Renewal Signal Room should include renew controlled.");
assert(app.includes("Executive review"), "Commercial Renewal Signal Room should include executive review.");
assert(app.includes("Commercial repair"), "Commercial Renewal Signal Room should include commercial repair.");
assert(app.includes("Hold renewal"), "Commercial Renewal Signal Room should include hold renewal.");
assert(app.includes("buildCommandCommercialRenewalSignalRoom"), "app.js is missing the Commercial Renewal Signal Room model.");
assert(app.includes("renderCommandCommercialRenewalSignalRoomPreview"), "app.js is missing the Commercial Renewal Signal Room render path.");
assert(app.includes("${renderCommandCommercialRenewalSignalRoomPreview(model, autopilot)}"), "Command Center is missing the Commercial Renewal Signal Room preview call.");
assert(app.includes('action === "copy-command-commercial-renewal-signal-room"'), "app.js is missing the Commercial Renewal Signal Room copy action.");
assert(app.includes("Renewal Outcome Memory Room"), "Renewal Outcome Memory Room release label is missing.");
assert(app.includes("Outcome memory score"), "Renewal Outcome Memory Room should include outcome memory score.");
assert(app.includes("Proof captured"), "Renewal Outcome Memory Room should include proof captured.");
assert(app.includes("Billing outcome"), "Renewal Outcome Memory Room should include billing outcome.");
assert(app.includes("Sponsor response"), "Renewal Outcome Memory Room should include sponsor response.");
assert(app.includes("Support outcome"), "Renewal Outcome Memory Room should include support outcome.");
assert(app.includes("Learning readiness"), "Renewal Outcome Memory Room should include learning readiness.");
assert(app.includes("Teach next renewal"), "Renewal Outcome Memory Room should include teach next renewal.");
assert(app.includes("Reuse with guardrails"), "Renewal Outcome Memory Room should include reuse with guardrails.");
assert(app.includes("Review before reuse"), "Renewal Outcome Memory Room should include review before reuse.");
assert(app.includes("Repair memory"), "Renewal Outcome Memory Room should include repair memory.");
assert(app.includes("Hold learning"), "Renewal Outcome Memory Room should include hold learning.");
assert(app.includes("buildCommandRenewalOutcomeMemoryRoom"), "app.js is missing the Renewal Outcome Memory Room model.");
assert(app.includes("renderCommandRenewalOutcomeMemoryRoomPreview"), "app.js is missing the Renewal Outcome Memory Room render path.");
assert(app.includes("${renderCommandRenewalOutcomeMemoryRoomPreview(model, autopilot)}"), "Command Center is missing the Renewal Outcome Memory Room preview call.");
assert(app.includes('action === "copy-command-renewal-outcome-memory-room"'), "app.js is missing the Renewal Outcome Memory Room copy action.");
assert(app.includes("Commercial Expansion Learning Release Room"), "Commercial Expansion Learning Release Room release label is missing.");
assert(app.includes("Learning release score"), "Commercial Expansion Learning Release Room should include learning release score.");
assert(app.includes("Reusable pattern"), "Commercial Expansion Learning Release Room should include reusable pattern.");
assert(app.includes("Tenant-only holds"), "Commercial Expansion Learning Release Room should include tenant-only holds.");
assert(app.includes("Retune task"), "Commercial Expansion Learning Release Room should include retune task.");
assert(app.includes("Release receipts"), "Commercial Expansion Learning Release Room should include release receipts.");
assert(app.includes("Commercial lift"), "Commercial Expansion Learning Release Room should include commercial lift.");
assert(app.includes("Release reusable learning"), "Commercial Expansion Learning Release Room should include release reusable learning.");
assert(app.includes("Canary first"), "Commercial Expansion Learning Release Room should include canary first.");
assert(app.includes("Tenant-only hold"), "Commercial Expansion Learning Release Room should include tenant-only hold.");
assert(app.includes("Block release"), "Commercial Expansion Learning Release Room should include block release.");
assert(app.includes("buildCommandCommercialExpansionLearningReleaseRoom"), "app.js is missing the Commercial Expansion Learning Release Room model.");
assert(app.includes("renderCommandCommercialExpansionLearningReleaseRoomPreview"), "app.js is missing the Commercial Expansion Learning Release Room render path.");
assert(app.includes("${renderCommandCommercialExpansionLearningReleaseRoomPreview(model, autopilot)}"), "Command Center is missing the Commercial Expansion Learning Release Room preview call.");
assert(app.includes('action === "copy-command-commercial-expansion-learning-release-room"'), "app.js is missing the Commercial Expansion Learning Release Room copy action.");
assert(app.includes("Sponsor Value Proof Pack"), "Sponsor Value Proof Pack release label is missing.");
assert(app.includes("Sponsor value score"), "Sponsor Value Proof Pack should include sponsor value score.");
assert(app.includes("Value proof"), "Sponsor Value Proof Pack should include value proof.");
assert(app.includes("Billing movement"), "Sponsor Value Proof Pack should include billing movement.");
assert(app.includes("Sponsor quote"), "Sponsor Value Proof Pack should include sponsor quote.");
assert(app.includes("Support calm"), "Sponsor Value Proof Pack should include support calm.");
assert(app.includes("Expansion ask"), "Sponsor Value Proof Pack should include expansion ask.");
assert(app.includes("Send sponsor pack"), "Sponsor Value Proof Pack should include send sponsor pack lane.");
assert(app.includes("Send with finance note"), "Sponsor Value Proof Pack should include finance note lane.");
assert(app.includes("Hold for support proof"), "Sponsor Value Proof Pack should include support hold lane.");
assert(app.includes("Repair buyer proof"), "Sponsor Value Proof Pack should include buyer proof repair lane.");
assert(app.includes("Executive review"), "Sponsor Value Proof Pack should include executive review lane.");
assert(app.includes("buildCommandSponsorValueProofPack"), "app.js is missing the Sponsor Value Proof Pack model.");
assert(app.includes("renderCommandSponsorValueProofPackPreview"), "app.js is missing the Sponsor Value Proof Pack render path.");
assert(app.includes("${renderCommandSponsorValueProofPackPreview(model, autopilot)}"), "Command Center is missing the Sponsor Value Proof Pack preview call.");
assert(app.includes('action === "copy-command-sponsor-value-proof-pack"'), "app.js is missing the Sponsor Value Proof Pack copy action.");
assert(app.includes("Renewal Learning Release Gate"), "Renewal Learning Release Gate release label is missing.");
assert(app.includes("Gate score"), "Renewal Learning Release Gate should include gate score.");
assert(app.includes("Proof completeness"), "Renewal Learning Release Gate should include proof completeness.");
assert(app.includes("Tenant safety"), "Renewal Learning Release Gate should include tenant safety.");
assert(app.includes("Learning signal"), "Renewal Learning Release Gate should include learning signal.");
assert(app.includes("Outcome reliability"), "Renewal Learning Release Gate should include outcome reliability.");
assert(app.includes("Gate receipts"), "Renewal Learning Release Gate should include gate receipts.");
assert(app.includes("Release reusable guidance"), "Renewal Learning Release Gate should include reusable guidance lane.");
assert(app.includes("Release with tenant guardrails"), "Renewal Learning Release Gate should include tenant guardrails lane.");
assert(app.includes("Keep tenant-local"), "Renewal Learning Release Gate should include tenant-local lane.");
assert(app.includes("Wait for more proof"), "Renewal Learning Release Gate should include proof wait lane.");
assert(app.includes("Retune before reuse"), "Renewal Learning Release Gate should include retune lane.");
assert(app.includes("buildCommandRenewalLearningReleaseGate"), "app.js is missing the Renewal Learning Release Gate model.");
assert(app.includes("renderCommandRenewalLearningReleaseGatePreview"), "app.js is missing the Renewal Learning Release Gate render path.");
assert(app.includes("${renderCommandRenewalLearningReleaseGatePreview(model, autopilot)}"), "Command Center is missing the Renewal Learning Release Gate preview call.");
assert(app.includes('action === "copy-command-renewal-learning-release-gate"'), "app.js is missing the Renewal Learning Release Gate copy action.");
assert(app.includes("Commercial Learning Canary Watch"), "Commercial Learning Canary Watch release label is missing.");
assert(app.includes("Canary watch score"), "Commercial Learning Canary Watch should include watch score.");
assert(app.includes("Canary fit"), "Commercial Learning Canary Watch should include canary fit.");
assert(app.includes("Live response"), "Commercial Learning Canary Watch should include live response.");
assert(app.includes("Support load"), "Commercial Learning Canary Watch should include support load.");
assert(app.includes("Privacy guard"), "Commercial Learning Canary Watch should include privacy guard.");
assert(app.includes("Graduation readiness"), "Commercial Learning Canary Watch should include graduation readiness.");
assert(app.includes("Graduate canary"), "Commercial Learning Canary Watch should include graduate lane.");
assert(app.includes("Continue canary"), "Commercial Learning Canary Watch should include continue lane.");
assert(app.includes("Keep tenant-local"), "Commercial Learning Canary Watch should include tenant-local lane.");
assert(app.includes("Rollback learning"), "Commercial Learning Canary Watch should include rollback lane.");
assert(app.includes("Retune canary"), "Commercial Learning Canary Watch should include retune lane.");
assert(app.includes("buildCommandCommercialLearningCanaryWatch"), "app.js is missing the Commercial Learning Canary Watch model.");
assert(app.includes("renderCommandCommercialLearningCanaryWatchPreview"), "app.js is missing the Commercial Learning Canary Watch render path.");
assert(app.includes("${renderCommandCommercialLearningCanaryWatchPreview(model, autopilot)}"), "Command Center is missing the Commercial Learning Canary Watch preview call.");
assert(app.includes('action === "copy-command-commercial-learning-canary-watch"'), "app.js is missing the Commercial Learning Canary Watch copy action.");
assert(app.includes("Sponsor Proof Reply Watch"), "Sponsor Proof Reply Watch release label is missing.");
assert(app.includes("Sponsor reply score"), "Sponsor Proof Reply Watch should include sponsor reply score.");
assert(app.includes("Sponsor signal"), "Sponsor Proof Reply Watch should include sponsor signal.");
assert(app.includes("Finance note"), "Sponsor Proof Reply Watch should include finance note.");
assert(app.includes("Support posture"), "Sponsor Proof Reply Watch should include support posture.");
assert(app.includes("Proof repair"), "Sponsor Proof Reply Watch should include proof repair.");
assert(app.includes("Executive clarity"), "Sponsor Proof Reply Watch should include executive clarity.");
assert(app.includes("Approve sponsor path"), "Sponsor Proof Reply Watch should include approve lane.");
assert(app.includes("Request finance note"), "Sponsor Proof Reply Watch should include finance note lane.");
assert(app.includes("Hold for support"), "Sponsor Proof Reply Watch should include support hold lane.");
assert(app.includes("Repair proof"), "Sponsor Proof Reply Watch should include proof repair lane.");
assert(app.includes("Executive review"), "Sponsor Proof Reply Watch should include executive review lane.");
assert(app.includes("buildCommandSponsorProofReplyWatch"), "app.js is missing the Sponsor Proof Reply Watch model.");
assert(app.includes("renderCommandSponsorProofReplyWatchPreview"), "app.js is missing the Sponsor Proof Reply Watch render path.");
assert(app.includes("${renderCommandSponsorProofReplyWatchPreview(model, autopilot)}"), "Command Center is missing the Sponsor Proof Reply Watch preview call.");
assert(app.includes('action === "copy-command-sponsor-proof-reply-watch"'), "app.js is missing the Sponsor Proof Reply Watch copy action.");
assert(app.includes("Tenant Learning Release Receipt"), "Tenant Learning Release Receipt release label is missing.");
assert(app.includes("Receipt score"), "Tenant Learning Release Receipt should include receipt score.");
assert(app.includes("Release proof"), "Tenant Learning Release Receipt should include release proof.");
assert(app.includes("Guardrail receipt"), "Tenant Learning Release Receipt should include guardrail receipt.");
assert(app.includes("Tenant-local pressure"), "Tenant Learning Release Receipt should include tenant-local pressure.");
assert(app.includes("Proof wait"), "Tenant Learning Release Receipt should include proof wait.");
assert(app.includes("Audit ready"), "Tenant Learning Release Receipt should include audit ready.");
assert(app.includes("Release receipt"), "Tenant Learning Release Receipt should include release receipt lane.");
assert(app.includes("Release guarded receipt"), "Tenant Learning Release Receipt should include guarded receipt lane.");
assert(app.includes("Keep tenant-local receipt"), "Tenant Learning Release Receipt should include tenant-local receipt lane.");
assert(app.includes("Wait for proof receipt"), "Tenant Learning Release Receipt should include proof wait lane.");
assert(app.includes("Retune receipt"), "Tenant Learning Release Receipt should include retune lane.");
assert(app.includes("buildCommandTenantLearningReleaseReceipt"), "app.js is missing the Tenant Learning Release Receipt model.");
assert(app.includes("renderCommandTenantLearningReleaseReceiptPreview"), "app.js is missing the Tenant Learning Release Receipt render path.");
assert(app.includes("${renderCommandTenantLearningReleaseReceiptPreview(model, autopilot)}"), "Command Center is missing the Tenant Learning Release Receipt preview call.");
assert(app.includes('action === "copy-command-tenant-learning-release-receipt"'), "app.js is missing the Tenant Learning Release Receipt copy action.");
assert(app.includes("Canary Graduation Decision Room"), "Canary Graduation Decision Room release label is missing.");
assert(app.includes("Graduation score"), "Canary Graduation Decision Room should include graduation score.");
assert(app.includes("Proof complete"), "Canary Graduation Decision Room should include proof complete.");
assert(app.includes("Safety boundary"), "Canary Graduation Decision Room should include safety boundary.");
assert(app.includes("Adoption signal"), "Canary Graduation Decision Room should include adoption signal.");
assert(app.includes("Rollback ready"), "Canary Graduation Decision Room should include rollback ready.");
assert(app.includes("Simplicity score"), "Canary Graduation Decision Room should include simplicity score.");
assert(app.includes("Graduate lesson"), "Canary Graduation Decision Room should include graduate lane.");
assert(app.includes("Extend canary"), "Canary Graduation Decision Room should include extend canary lane.");
assert(app.includes("Keep tenant-local"), "Canary Graduation Decision Room should include tenant-local lane.");
assert(app.includes("Roll back lesson"), "Canary Graduation Decision Room should include rollback lane.");
assert(app.includes("Retune lesson"), "Canary Graduation Decision Room should include retune lane.");
assert(app.includes("buildCommandCanaryGraduationDecisionRoom"), "app.js is missing the Canary Graduation Decision Room model.");
assert(app.includes("renderCommandCanaryGraduationDecisionRoomPreview"), "app.js is missing the Canary Graduation Decision Room render path.");
assert(app.includes("${renderCommandCanaryGraduationDecisionRoomPreview(model, autopilot)}"), "Command Center is missing the Canary Graduation Decision Room preview call.");
assert(app.includes('action === "copy-command-canary-graduation-decision-room"'), "app.js is missing the Canary Graduation Decision Room copy action.");
assert(app.includes("Sponsor Reply Learning Receipt"), "Sponsor Reply Learning Receipt release label is missing.");
assert(app.includes("Receipt score"), "Sponsor Reply Learning Receipt should include receipt score.");
assert(app.includes("Learning signal"), "Sponsor Reply Learning Receipt should include learning signal.");
assert(app.includes("Finance clarity"), "Sponsor Reply Learning Receipt should include finance clarity.");
assert(app.includes("Support readiness"), "Sponsor Reply Learning Receipt should include support readiness.");
assert(app.includes("Proof confidence"), "Sponsor Reply Learning Receipt should include proof confidence.");
assert(app.includes("Executive handoff"), "Sponsor Reply Learning Receipt should include executive handoff.");
assert(app.includes("Release sponsor learning"), "Sponsor Reply Learning Receipt should include release lane.");
assert(app.includes("Send finance receipt"), "Sponsor Reply Learning Receipt should include finance lane.");
assert(app.includes("Hold for support receipt"), "Sponsor Reply Learning Receipt should include support lane.");
assert(app.includes("Repair proof receipt"), "Sponsor Reply Learning Receipt should include proof repair lane.");
assert(app.includes("Executive learning review"), "Sponsor Reply Learning Receipt should include executive review lane.");
assert(app.includes("buildCommandSponsorReplyLearningReceipt"), "app.js is missing the Sponsor Reply Learning Receipt model.");
assert(app.includes("renderCommandSponsorReplyLearningReceiptPreview"), "app.js is missing the Sponsor Reply Learning Receipt render path.");
assert(app.includes("${renderCommandSponsorReplyLearningReceiptPreview(model, autopilot)}"), "Command Center is missing the Sponsor Reply Learning Receipt preview call.");
assert(app.includes('action === "copy-command-sponsor-reply-learning-receipt"'), "app.js is missing the Sponsor Reply Learning Receipt copy action.");
assert(app.includes("Learning Receipt Audit Trail"), "Learning Receipt Audit Trail release label is missing.");
assert(app.includes("Audit score"), "Learning Receipt Audit Trail should include audit score.");
assert(app.includes("Source decision"), "Learning Receipt Audit Trail should include source decision.");
assert(app.includes("Guardrail"), "Learning Receipt Audit Trail should include guardrail.");
assert(app.includes("Proof wait"), "Learning Receipt Audit Trail should include proof wait.");
assert(app.includes("Retune"), "Learning Receipt Audit Trail should include retune.");
assert(app.includes("Owner"), "Learning Receipt Audit Trail should include owner.");
assert(app.includes("Review evidence"), "Learning Receipt Audit Trail should include review evidence.");
assert(app.includes("Publish audit trail"), "Learning Receipt Audit Trail should include publish lane.");
assert(app.includes("Hold for guardrail"), "Learning Receipt Audit Trail should include guardrail hold lane.");
assert(app.includes("Wait for proof"), "Learning Receipt Audit Trail should include proof wait lane.");
assert(app.includes("Retune before reuse"), "Learning Receipt Audit Trail should include retune lane.");
assert(app.includes("Review audit trail"), "Learning Receipt Audit Trail should include review lane.");
assert(app.includes("buildCommandLearningReceiptAuditTrail"), "app.js is missing the Learning Receipt Audit Trail model.");
assert(app.includes("renderCommandLearningReceiptAuditTrailPreview"), "app.js is missing the Learning Receipt Audit Trail render path.");
assert(app.includes("${renderCommandLearningReceiptAuditTrailPreview(model, autopilot)}"), "Command Center is missing the Learning Receipt Audit Trail preview call.");
assert(app.includes('action === "copy-command-learning-receipt-audit-trail"'), "app.js is missing the Learning Receipt Audit Trail copy action.");
assert(app.includes("Side Rail Workspace Shell"), "Side Rail Workspace Shell release label is missing.");
assert(app.includes("SIDE_RAIL_GROUPS"), "app.js is missing side rail groups.");
assert(app.includes("function renderSideNavigation"), "app.js is missing the side navigation renderer.");
assert(app.includes("function renderRoomsTopUtility"), "app.js is missing the top Rooms utility renderer.");
assert(app.includes('connectedWorkspace ? "everyday-workspace" : `shell-rail-${escapeHtml(state.navRailSide)}`'), "app.js is missing the connected or demo navigation layout.");
assert(app.includes('navRailSide: initialUiPrefs.navRailSide === "right" ? "right" : "left"'), "app.js is missing side rail preference memory.");
assert(app.includes('action === "toggle-nav-rail-side"'), "app.js is missing the side rail toggle action.");
assert(app.includes("Rail: ${state.navRailSide === \"right\" ? \"Right\" : \"Left\"}"), "app.js is missing the side rail toggle label.");
assert(app.includes("Side Rail Click Stability Hotfix"), "Side Rail Click Stability Hotfix release label is missing.");
assert(app.includes("const sameView = cleanView === state.view"), "openView is missing the same-view render guard.");
assert(app.includes("const hadOpenOverlay = state.roomsOpen || state.adminToolsOpen || state.quickSearchOpen || Boolean(state.quickSearch);"), "openView is missing overlay-aware same-view handling.");
assert(!app.includes("function renderShell() {\n    ensureAccessibleView();\n    hydrateRouteView();"), "renderShell should not hydrate the route during every render.");
assert(app.includes("COMMAND_INTELLIGENCE_ARCHIVE_RENDER_PATHS"), "app.js is missing the command archive render-path index.");
assert(app.includes("COMMAND_RELEASE_RAIL_RENDER_PATHS"), "app.js is missing the command release rail render-path index.");
assert(app.includes("function renderCommandIntelligenceArchivePreview"), "app.js is missing the lightweight command archive preview.");
assert(app.includes("function renderCommandReleaseRailPreview"), "app.js is missing the lightweight command release rail preview.");
assert(app.includes("${false ? `"), "Command Center should keep archived release render paths out of first paint.");
assert(app.includes("v736 side rail click stability hotfix"), "Build Phase is missing the v736 side rail click stability hotfix track.");
assert(app.includes("v737 calm navigation flow"), "Calm Navigation Flow release history is missing.");
assert(app.includes("CALM_NAV_FLOW_STEPS"), "app.js is missing the calm navigation flow steps.");
assert(app.includes("CALM_NAV_FLOW_BY_VIEW"), "app.js is missing the calm navigation flow map.");
assert(app.includes("function renderSideRailFocusPanel"), "app.js is missing the side rail focus panel.");
assert(app.includes("function renderCalmNavigationPath"), "app.js is missing the calm navigation path renderer.");
assert(app.includes("${renderCalmNavigationPath()}"), "renderShell is missing the calm navigation path.");
assert(app.includes("v737 calm navigation flow"), "Build Phase is missing the v737 calm navigation flow track.");
assert(app.includes("v738 renewal outcome memory room"), "Build Phase is missing the v738 renewal outcome memory room track.");
assert(app.includes("Calm Layout Polish"), "Calm Layout Polish release label is missing.");
assert(app.includes("command-daily-flow"), "Command Center is missing the v700 daily-flow wrapper.");
assert(app.includes("command-daily-flow-rail"), "Command Center is missing the v700 daily-flow rail.");
assert(app.includes("Room Rhythm Polish"), "Room Rhythm Polish release label is missing.");
assert(app.includes("v735 side rail workspace shell"), "Build Phase is missing the v735 side rail workspace shell track.");
assert(app.includes("v734 commercial renewal signal room"), "Build Phase is missing the v734 commercial renewal signal room track.");
assert(app.includes("v733 first expansion outcome watch"), "Build Phase is missing the v733 first expansion outcome watch track.");
assert(app.includes("v732 tenant passport activation gate"), "Build Phase is missing the v732 tenant passport activation gate track.");
assert(app.includes("v731 pilot commercial activation ledger"), "Build Phase is missing the v731 pilot commercial activation ledger track.");
assert(app.includes("v730 expansion pilot first review room"), "Build Phase is missing the v730 expansion pilot first review room track.");
assert(app.includes("v729 reusable learning passport"), "Build Phase is missing the v729 reusable learning passport track.");
assert(app.includes("v728 sponsor decision receipt room"), "Build Phase is missing the v728 sponsor decision receipt room track.");
assert(app.includes("v727 expansion pilot operating plan"), "Build Phase is missing the v727 expansion pilot operating plan track.");
assert(app.includes("v726 reuse release decision gate"), "Build Phase is missing the v726 reuse release decision gate track.");
assert(app.includes("v725 sponsor expansion proposal pack"), "Build Phase is missing the v725 sponsor expansion proposal pack track.");
assert(app.includes("v724 expansion scope decision desk"), "Build Phase is missing the v724 expansion scope decision desk track.");
assert(app.includes("v723 reuse outcome confidence room"), "Build Phase is missing the v723 reuse outcome confidence room track.");
assert(app.includes("v722 tenant sponsor review pack"), "Build Phase is missing the v722 tenant sponsor review pack track.");
assert(app.includes("v721 pilot renewal signal room"), "Build Phase is missing the v721 pilot renewal signal room track.");
assert(app.includes("v720 guidance reuse ledger"), "Build Phase is missing the v720 guidance reuse ledger track.");
assert(app.includes("v719 tenant day-one evidence export"), "Build Phase is missing the v719 tenant day-one evidence export track.");
assert(app.includes("v718 first pilot success pulse"), "Build Phase is missing the v718 first pilot success pulse track.");
assert(app.includes("v717 learning release approval room"), "Build Phase is missing the v717 learning release approval room track.");
assert(app.includes("v716 tenant launch day runbook"), "Build Phase is missing the v716 tenant launch day runbook track.");
assert(app.includes("v715 pilot launch decision room"), "Build Phase is missing the v715 pilot launch decision room track.");
assert(app.includes("v714 live learning safety monitor"), "Build Phase is missing the v714 live learning safety monitor track.");
assert(app.includes("v713 first tenant admin console"), "Build Phase is missing the v713 first tenant admin console track.");
assert(app.includes("v712 pilot signoff evidence pack"), "Build Phase is missing the v712 pilot signoff evidence pack track.");
assert(app.includes("v711 learning rollback console"), "Build Phase is missing the v711 learning rollback console track.");
assert(app.includes("v710 tenant invite workflow"), "Build Phase is missing the v710 tenant invite workflow track.");
assert(app.includes("v709 staging proof sprint board"), "Build Phase is missing the v709 staging proof sprint track.");
assert(app.includes("v708 sandbox graduation gate"), "Build Phase is missing the v708 sandbox graduation gate track.");
assert(app.includes("v707 role access template pack"), "Build Phase is missing the v707 role access template pack track.");
assert(app.includes("v706 private backend issue wave"), "Build Phase is missing the v706 private backend issue wave track.");
assert(app.includes("v705 customer learning sandbox"), "Build Phase is missing the v705 customer learning sandbox track.");
assert(app.includes("v704 role-based home console"), "Build Phase is missing the v704 role-based home console track.");
assert(app.includes("v703 enterprise control plane blueprint"), "Build Phase is missing the v703 enterprise control plane blueprint track.");
assert(app.includes("v702 customer network learning council"), "Build Phase is missing the v702 customer network learning council track.");
assert(app.includes("v701 room rhythm polish"), "Build Phase is missing the v701 room rhythm track.");
assert(app.includes("pursuitdesk-private-repo-handoff-email-pack-v735.json"), "Build Phase artifact downloads should use v735 names.");
assert(app.includes("Calm UX Flow"), "Calm UX Flow release label is missing.");
assert(app.includes("function buildCommandCalmUxFlow"), "app.js is missing the Calm UX Flow model.");
assert(app.includes("function renderCommandCalmUxFlow"), "app.js is missing the Calm UX Flow render path.");
assert(app.includes("${renderCommandCalmUxFlow(model, autopilot)}"), "Command Center is missing the Calm UX Flow preview call.");
assert(app.includes("command-intelligence-archive-fold"), "Command Center is missing the folded AI intelligence archive.");
assert(app.includes('action === "copy-command-calm-ux-flow"'), "app.js is missing the Calm UX Flow copy action.");
assert(app.includes("v740 sponsor value proof pack"), "Build Phase is missing the v740 sponsor value proof pack track.");
assert(app.includes("First Pilot Renewal Signal Thread"), "First Pilot Renewal Signal Thread release label is missing.");
assert(app.includes("function buildCommandFirstPilotRenewalSignalThread"), "app.js is missing the First Pilot Renewal Signal Thread model.");
assert(app.includes("function renderCommandFirstPilotRenewalSignalThreadPreview"), "app.js is missing the First Pilot Renewal Signal Thread render path.");
assert(app.includes("${renderCommandFirstPilotRenewalSignalThreadPreview(model, autopilot)}"), "Command Center is missing the First Pilot Renewal Signal Thread hidden render path.");
assert(app.includes("copy-command-first-pilot-renewal-signal-thread"), "app.js is missing the First Pilot Renewal Signal Thread copy action.");
assert(app.includes("Renewal signal"), "First Pilot Renewal Signal Thread should include the renewal signal.");
assert(app.includes("Renewal intent"), "First Pilot Renewal Signal Thread should include the renewal intent signal.");
assert(app.includes("Sponsor thread"), "First Pilot Renewal Signal Thread should include the sponsor thread signal.");
assert(app.includes("Outcome proof"), "First Pilot Renewal Signal Thread should include the outcome proof signal.");
assert(app.includes("Value continuity"), "First Pilot Renewal Signal Thread should include the value continuity signal.");
assert(app.includes("Support calm"), "First Pilot Renewal Signal Thread should include the support calm signal.");
assert(app.includes("Boundary lock"), "First Pilot Renewal Signal Thread should include the boundary lock signal.");
assert(app.includes("Expansion option"), "First Pilot Renewal Signal Thread should include the expansion option signal.");
assert(app.includes("Renew and prepare expansion"), "First Pilot Renewal Signal Thread should include the renew and prepare expansion option.");
assert(app.includes("v762 first pilot renewal signal thread"), "Build Phase is missing the v762 first pilot renewal signal thread track.");
assert(app.includes("First Pilot Sponsor Renewal Bridge"), "First Pilot Sponsor Renewal Bridge release label is missing.");
assert(app.includes("function buildCommandFirstPilotSponsorRenewalBridge"), "app.js is missing the First Pilot Sponsor Renewal Bridge model.");
assert(app.includes("function renderCommandFirstPilotSponsorRenewalBridgePreview"), "app.js is missing the First Pilot Sponsor Renewal Bridge render path.");
assert(app.includes("${renderCommandFirstPilotSponsorRenewalBridgePreview(model, autopilot)}"), "Command Center is missing the First Pilot Sponsor Renewal Bridge hidden render path.");
assert(app.includes("copy-command-first-pilot-sponsor-renewal-bridge"), "app.js is missing the First Pilot Sponsor Renewal Bridge copy action.");
assert(app.includes("Sponsor bridge"), "First Pilot Sponsor Renewal Bridge should include the sponsor bridge signal.");
assert(app.includes("Sponsor ask"), "First Pilot Sponsor Renewal Bridge should include the sponsor ask signal.");
assert(app.includes("Renewal proof"), "First Pilot Sponsor Renewal Bridge should include the renewal proof signal.");
assert(app.includes("Value case"), "First Pilot Sponsor Renewal Bridge should include the value case signal.");
assert(app.includes("Support promise"), "First Pilot Sponsor Renewal Bridge should include the support promise signal.");
assert(app.includes("Boundary promise"), "First Pilot Sponsor Renewal Bridge should include the boundary promise signal.");
assert(app.includes("Expansion guard"), "First Pilot Sponsor Renewal Bridge should include the expansion guard signal.");
assert(app.includes("Proof repair lane"), "First Pilot Sponsor Renewal Bridge should include the proof repair lane signal.");
assert(app.includes("Open sponsor bridge"), "First Pilot Sponsor Renewal Bridge should include the open sponsor bridge option.");
assert(app.includes("v763 first pilot sponsor renewal bridge"), "Build Phase is missing the v763 first pilot sponsor renewal bridge track.");
assert(app.includes("First Pilot Expansion Safety Gate"), "First Pilot Expansion Safety Gate release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionSafetyGateSummary"), "app.js is missing the First Pilot Expansion Safety Gate summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionSafetyGate"), "app.js is missing the First Pilot Expansion Safety Gate model.");
assert(app.includes("function renderCommandFirstPilotExpansionSafetyGatePreview"), "app.js is missing the First Pilot Expansion Safety Gate render path.");
assert(app.includes("${renderCommandFirstPilotExpansionSafetyGatePreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Safety Gate hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-safety-gate"), "app.js is missing the First Pilot Expansion Safety Gate copy action.");
assert(app.includes("Expansion safety"), "First Pilot Expansion Safety Gate should include the expansion safety signal.");
assert(app.includes("Expansion scope"), "First Pilot Expansion Safety Gate should include the expansion scope signal.");
assert(app.includes("Sponsor consent"), "First Pilot Expansion Safety Gate should include the sponsor consent signal.");
assert(app.includes("Proof boundary"), "First Pilot Expansion Safety Gate should include the proof boundary signal.");
assert(app.includes("Support capacity"), "First Pilot Expansion Safety Gate should include the support capacity signal.");
assert(app.includes("Tenant safety"), "First Pilot Expansion Safety Gate should include the tenant safety signal.");
assert(app.includes("Rollback readiness"), "First Pilot Expansion Safety Gate should include the rollback readiness signal.");
assert(app.includes("Learning boundary"), "First Pilot Expansion Safety Gate should include the learning boundary signal.");
assert(app.includes("Open expansion gate"), "First Pilot Expansion Safety Gate should include the open expansion gate option.");
assert(app.includes("v764 first pilot expansion safety gate"), "Build Phase is missing the v764 first pilot expansion safety gate track.");
assert(app.includes("First Pilot Renewal Proof Pack"), "First Pilot Renewal Proof Pack release label is missing.");
assert(app.includes("function buildCommandFirstPilotRenewalProofPackSummary"), "app.js is missing the First Pilot Renewal Proof Pack summary model.");
assert(app.includes("function buildCommandFirstPilotRenewalProofPack"), "app.js is missing the First Pilot Renewal Proof Pack model.");
assert(app.includes("function renderCommandFirstPilotRenewalProofPackPreview"), "app.js is missing the First Pilot Renewal Proof Pack render path.");
assert(app.includes("${renderCommandFirstPilotRenewalProofPackPreview(model, autopilot)}"), "Command Center is missing the First Pilot Renewal Proof Pack hidden render path.");
assert(app.includes("copy-command-first-pilot-renewal-proof-pack"), "app.js is missing the First Pilot Renewal Proof Pack copy action.");
assert(app.includes("Renewal proof pack"), "First Pilot Renewal Proof Pack should include the renewal proof pack signal.");
assert(app.includes("Proof readiness"), "First Pilot Renewal Proof Pack should include the proof readiness signal.");
assert(app.includes("Sponsor answer"), "First Pilot Renewal Proof Pack should include the sponsor answer signal.");
assert(app.includes("Outcome evidence"), "First Pilot Renewal Proof Pack should include the outcome evidence signal.");
assert(app.includes("Support calm"), "First Pilot Renewal Proof Pack should include the support calm signal.");
assert(app.includes("Value line"), "First Pilot Renewal Proof Pack should include the value line signal.");
assert(app.includes("Boundary lock"), "First Pilot Renewal Proof Pack should include the boundary lock signal.");
assert(app.includes("Buyer-safe line"), "First Pilot Renewal Proof Pack should include the buyer-safe line signal.");
assert(app.includes("Send renewal proof pack"), "First Pilot Renewal Proof Pack should include the send renewal proof pack option.");
assert(app.includes("v765 first pilot renewal proof pack"), "Build Phase is missing the v765 first pilot renewal proof pack track.");
assert(app.includes("First Pilot Expansion Scope Receipt"), "First Pilot Expansion Scope Receipt release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionScopeReceiptSummary"), "app.js is missing the First Pilot Expansion Scope Receipt summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionScopeReceipt"), "app.js is missing the First Pilot Expansion Scope Receipt model.");
assert(app.includes("function renderCommandFirstPilotExpansionScopeReceiptPreview"), "app.js is missing the First Pilot Expansion Scope Receipt render path.");
assert(app.includes("${renderCommandFirstPilotExpansionScopeReceiptPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Scope Receipt hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-scope-receipt"), "app.js is missing the First Pilot Expansion Scope Receipt copy action.");
assert(app.includes("Expansion scope receipt"), "First Pilot Expansion Scope Receipt should include the scope receipt signal.");
assert(app.includes("Scope fit"), "First Pilot Expansion Scope Receipt should include the scope fit signal.");
assert(app.includes("Sponsor boundary"), "First Pilot Expansion Scope Receipt should include the sponsor boundary signal.");
assert(app.includes("Renewal proof"), "First Pilot Expansion Scope Receipt should include the renewal proof signal.");
assert(app.includes("Rollout owner"), "First Pilot Expansion Scope Receipt should include the rollout owner signal.");
assert(app.includes("Support promise"), "First Pilot Expansion Scope Receipt should include the support promise signal.");
assert(app.includes("Rollback route"), "First Pilot Expansion Scope Receipt should include the rollback route signal.");
assert(app.includes("Commercial limit"), "First Pilot Expansion Scope Receipt should include the commercial limit signal.");
assert(app.includes("Issue expansion scope receipt"), "First Pilot Expansion Scope Receipt should include the issue expansion scope receipt option.");
assert(app.includes("v766 first pilot expansion scope receipt"), "Build Phase is missing the v766 first pilot expansion scope receipt track.");
assert(app.includes("First Pilot Expansion Pilot Launch Pack"), "First Pilot Expansion Pilot Launch Pack release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionPilotLaunchPackSummary"), "app.js is missing the First Pilot Expansion Pilot Launch Pack summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionPilotLaunchPack"), "app.js is missing the First Pilot Expansion Pilot Launch Pack model.");
assert(app.includes("function renderCommandFirstPilotExpansionPilotLaunchPackPreview"), "app.js is missing the First Pilot Expansion Pilot Launch Pack render path.");
assert(app.includes("${renderCommandFirstPilotExpansionPilotLaunchPackPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Pilot Launch Pack hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-pilot-launch-pack"), "app.js is missing the First Pilot Expansion Pilot Launch Pack copy action.");
assert(app.includes("Expansion pilot launch"), "First Pilot Expansion Pilot Launch Pack should include the expansion pilot launch signal.");
assert(app.includes("Pilot users"), "First Pilot Expansion Pilot Launch Pack should include the pilot users signal.");
assert(app.includes("Rollout owner"), "First Pilot Expansion Pilot Launch Pack should include the rollout owner signal.");
assert(app.includes("Support promise"), "First Pilot Expansion Pilot Launch Pack should include the support promise signal.");
assert(app.includes("Rollback route"), "First Pilot Expansion Pilot Launch Pack should include the rollback route signal.");
assert(app.includes("First-review proof"), "First Pilot Expansion Pilot Launch Pack should include the first-review proof signal.");
assert(app.includes("Access start"), "First Pilot Expansion Pilot Launch Pack should include the access start signal.");
assert(app.includes("Commercial start"), "First Pilot Expansion Pilot Launch Pack should include the commercial start signal.");
assert(app.includes("Launch expansion pilot"), "First Pilot Expansion Pilot Launch Pack should include the launch expansion pilot option.");
assert(app.includes("v767 first pilot expansion pilot launch pack"), "Build Phase is missing the v767 first pilot expansion pilot launch pack track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Market Pilot Launch Guard"), "First Pilot Expansion Rollout Reuse Market Pilot Launch Guard release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketPilotLaunchGuardSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Launch Guard summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketPilotLaunchGuard"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Launch Guard model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseMarketPilotLaunchGuardPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Launch Guard render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseMarketPilotLaunchGuardPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Market Pilot Launch Guard hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-guard"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Launch Guard copy action.");
assert(app.includes("Pilot launch guard"), "First Pilot Expansion Rollout Reuse Market Pilot Launch Guard should include the launch guard signal.");
assert(app.includes("Launch moment"), "First Pilot Expansion Rollout Reuse Market Pilot Launch Guard should include launch moment.");
assert(app.includes("Owner command"), "First Pilot Expansion Rollout Reuse Market Pilot Launch Guard should include owner command.");
assert(app.includes("Support guard"), "First Pilot Expansion Rollout Reuse Market Pilot Launch Guard should include support guard.");
assert(app.includes("Rollback guard"), "First Pilot Expansion Rollout Reuse Market Pilot Launch Guard should include rollback guard.");
assert(app.includes("Proof guard"), "First Pilot Expansion Rollout Reuse Market Pilot Launch Guard should include proof guard.");
assert(app.includes("Sponsor guard"), "First Pilot Expansion Rollout Reuse Market Pilot Launch Guard should include sponsor guard.");
assert(app.includes("Review guard"), "First Pilot Expansion Rollout Reuse Market Pilot Launch Guard should include review guard.");
assert(app.includes("Tenant boundary"), "First Pilot Expansion Rollout Reuse Market Pilot Launch Guard should include tenant boundary.");
assert(app.includes("Open launch guard"), "First Pilot Expansion Rollout Reuse Market Pilot Launch Guard should include the open launch guard option.");
assert(app.includes("v804 first pilot expansion rollout reuse market pilot launch guard"), "Build Phase is missing the v804 first pilot expansion rollout reuse market pilot launch guard track.");
[
  ["FirstReviewReceipt", "First Pilot Expansion Rollout Reuse Market Pilot First Review Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-review-receipt", "First review receipt", "v805 first pilot expansion rollout reuse market pilot first review receipt"],
  ["OutcomeWatch", "First Pilot Expansion Rollout Reuse Market Pilot Outcome Watch", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-outcome-watch", "Pilot outcome watch", "v806 first pilot expansion rollout reuse market pilot outcome watch"],
  ["LearningProof", "First Pilot Expansion Rollout Reuse Market Pilot Learning Proof", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-learning-proof", "Pilot learning proof", "v807 first pilot expansion rollout reuse market pilot learning proof"],
  ["ExpansionDecisionGate", "First Pilot Expansion Rollout Reuse Market Pilot Expansion Decision Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-expansion-decision-gate", "Pilot expansion decision gate", "v808 first pilot expansion rollout reuse market pilot expansion decision gate"],
  ["CloseoutPack", "First Pilot Expansion Rollout Reuse Market Pilot Closeout Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-closeout-pack", "Pilot closeout pack", "v809 first pilot expansion rollout reuse market pilot closeout pack"],
  ["SponsorReadout", "First Pilot Expansion Rollout Reuse Market Pilot Sponsor Readout", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-sponsor-readout", "Pilot sponsor readout", "v810 first pilot expansion rollout reuse market pilot sponsor readout"],
  ["SupportHandoff", "First Pilot Expansion Rollout Reuse Market Pilot Support Handoff", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-support-handoff", "Pilot support handoff", "v811 first pilot expansion rollout reuse market pilot support handoff"],
  ["RenewalTrigger", "First Pilot Expansion Rollout Reuse Market Pilot Renewal Trigger", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-renewal-trigger", "Pilot renewal trigger", "v812 first pilot expansion rollout reuse market pilot renewal trigger"],
  ["EvidenceExport", "First Pilot Expansion Rollout Reuse Market Pilot Evidence Export", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-evidence-export", "Pilot evidence export", "v813 first pilot expansion rollout reuse market pilot evidence export"],
  ["LaunchQaIssueWave", "First Pilot Expansion Rollout Reuse Market Pilot Launch QA Issue Wave", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-qa-issue-wave", "Pilot launch QA issue wave", "v814 first pilot expansion rollout reuse market pilot launch qa issue wave"],
  ["CustomerStoryRoom", "First Pilot Expansion Rollout Reuse Market Pilot Customer Story Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-story-room", "Pilot customer story room", "v815 first pilot expansion rollout reuse market pilot customer story room"],
  ["StagingBacklog", "First Pilot Expansion Rollout Reuse Market Pilot Staging Backlog", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-staging-backlog", "Pilot staging backlog", "v816 first pilot expansion rollout reuse market pilot staging backlog"],
  ["LaunchGovernancePack", "First Pilot Expansion Rollout Reuse Market Pilot Launch Governance Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-governance-pack", "Pilot launch governance pack", "v817 first pilot expansion rollout reuse market pilot launch governance pack"],
  ["BillingAccessReadiness", "First Pilot Expansion Rollout Reuse Market Pilot Billing Access Readiness", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-billing-access-readiness", "Pilot billing access readiness", "v818 first pilot expansion rollout reuse market pilot billing access readiness"],
  ["ProductionBackendBridge", "First Pilot Expansion Rollout Reuse Market Pilot Production Backend Bridge", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-backend-bridge", "Pilot production backend bridge", "v819 first pilot expansion rollout reuse market pilot production backend bridge"],
  ["DataMigrationRehearsal", "First Pilot Expansion Rollout Reuse Market Pilot Data Migration Rehearsal", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-data-migration-rehearsal", "Pilot data migration rehearsal", "v820 first pilot expansion rollout reuse market pilot data migration rehearsal"],
  ["AuthBoundaryTest", "First Pilot Expansion Rollout Reuse Market Pilot Auth Boundary Test", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-auth-boundary-test", "Pilot auth boundary test", "v821 first pilot expansion rollout reuse market pilot auth boundary test"],
  ["AuditStorageProof", "First Pilot Expansion Rollout Reuse Market Pilot Audit Storage Proof", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-audit-storage-proof", "Pilot audit storage proof", "v822 first pilot expansion rollout reuse market pilot audit storage proof"],
  ["TenantCutoverDryRun", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Cutover Dry Run", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-cutover-dry-run", "Pilot tenant cutover dry run", "v823 first pilot expansion rollout reuse market pilot tenant cutover dry run"],
  ["ProductionPilotReadinessGate", "First Pilot Expansion Rollout Reuse Market Pilot Production Pilot Readiness Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-pilot-readiness-gate", "Pilot production readiness gate", "v824 first pilot expansion rollout reuse market pilot production pilot readiness gate"],
  ["CustomerPilotGoLiveScript", "First Pilot Expansion Rollout Reuse Market Pilot Customer Pilot Go-Live Script", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-pilot-go-live-script", "Pilot customer go-live script", "v825 first pilot expansion rollout reuse market pilot customer pilot go-live script"],
  ["DayOneSupportWatch", "First Pilot Expansion Rollout Reuse Market Pilot Day-One Support Watch", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-day-one-support-watch", "Pilot day-one support watch", "v826 first pilot expansion rollout reuse market pilot day-one support watch"],
  ["LiveOutcomeReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Live Outcome Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-live-outcome-receipt", "Pilot live outcome receipt", "v827 first pilot expansion rollout reuse market pilot live outcome receipt"],
  ["IncidentLearningLoop", "First Pilot Expansion Rollout Reuse Market Pilot Incident Learning Loop", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-incident-learning-loop", "Pilot incident learning loop", "v828 first pilot expansion rollout reuse market pilot incident learning loop"],
  ["SponsorDaySevenReviewPack", "First Pilot Expansion Rollout Reuse Market Pilot Sponsor Day-Seven Review Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-sponsor-day-seven-review-pack", "Pilot sponsor day-seven review pack", "v829 first pilot expansion rollout reuse market pilot sponsor day-seven review pack"],
  ["RenewalDecisionRoom", "First Pilot Expansion Rollout Reuse Market Pilot Renewal Decision Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-renewal-decision-room", "Pilot renewal decision room", "v830 first pilot expansion rollout reuse market pilot renewal decision room"],
  ["ExpansionOfferDraft", "First Pilot Expansion Rollout Reuse Market Pilot Expansion Offer Draft", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-expansion-offer-draft", "Pilot expansion offer draft", "v831 first pilot expansion rollout reuse market pilot expansion offer draft"],
  ["LearningReuseApproval", "First Pilot Expansion Rollout Reuse Market Pilot Learning Reuse Approval", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-learning-reuse-approval", "Pilot learning reuse approval", "v832 first pilot expansion rollout reuse market pilot learning reuse approval"],
  ["SecondPilotCandidateSelector", "First Pilot Expansion Rollout Reuse Market Pilot Second Pilot Candidate Selector", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-second-pilot-candidate-selector", "Pilot second candidate selector", "v833 first pilot expansion rollout reuse market pilot second pilot candidate selector"],
  ["MarketReadinessProofBoard", "First Pilot Expansion Rollout Reuse Market Pilot Market Readiness Proof Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-market-readiness-proof-board", "Pilot market readiness proof board", "v834 first pilot expansion rollout reuse market pilot market readiness proof board"],
  ["WiderLaunchCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Wider Launch Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-wider-launch-council", "Pilot wider launch council", "v835 first pilot expansion rollout reuse market pilot wider launch council"],
  ["RegionReadinessMap", "First Pilot Expansion Rollout Reuse Market Pilot Region Readiness Map", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-region-readiness-map", "Pilot region readiness map", "v836 first pilot expansion rollout reuse market pilot region readiness map"],
  ["ControlledScaleGate", "First Pilot Expansion Rollout Reuse Market Pilot Controlled Scale Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-controlled-scale-gate", "Pilot controlled scale gate", "v837 first pilot expansion rollout reuse market pilot controlled scale gate"],
  ["SecondPilotGoLivePacket", "First Pilot Expansion Rollout Reuse Market Pilot Second Pilot Go-Live Packet", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-second-pilot-go-live-packet", "Pilot second go-live packet", "v838 first pilot expansion rollout reuse market pilot second pilot go-live packet"],
  ["MarketLearningConsentLedger", "First Pilot Expansion Rollout Reuse Market Pilot Market Learning Consent Ledger", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-market-learning-consent-ledger", "Pilot market learning consent ledger", "v839 first pilot expansion rollout reuse market pilot market learning consent ledger"],
  ["LearningReusePolicyPack", "First Pilot Expansion Rollout Reuse Market Pilot Learning Reuse Policy Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-learning-reuse-policy-pack", "Pilot learning reuse policy pack", "v840 first pilot expansion rollout reuse market pilot learning reuse policy pack"],
  ["PartnerDemoBoundary", "First Pilot Expansion Rollout Reuse Market Pilot Partner Demo Boundary", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-partner-demo-boundary", "Pilot partner demo boundary", "v841 first pilot expansion rollout reuse market pilot partner demo boundary"],
  ["MultiTenantControlDraft", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Tenant Control Draft", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-tenant-control-draft", "Pilot multi-tenant control draft", "v842 first pilot expansion rollout reuse market pilot multi tenant control draft"],
  ["ProductionAuditReceiptStore", "First Pilot Expansion Rollout Reuse Market Pilot Production Audit Receipt Store", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-audit-receipt-store", "Pilot production audit receipt store", "v843 first pilot expansion rollout reuse market pilot production audit receipt store"],
  ["TenantAdminConsoleBlueprint", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Admin Console Blueprint", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-admin-console-blueprint", "Pilot tenant admin console blueprint", "v844 first pilot expansion rollout reuse market pilot tenant admin console blueprint"],
  ["ProductionImplementationPlanner", "First Pilot Expansion Rollout Reuse Market Pilot Production Implementation Planner", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-implementation-planner", "Pilot production implementation planner", "v845 first pilot expansion rollout reuse market pilot production implementation planner"],
  ["BackendContractMap", "First Pilot Expansion Rollout Reuse Market Pilot Backend Contract Map", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-backend-contract-map", "Pilot backend contract map", "v846 first pilot expansion rollout reuse market pilot backend contract map"],
  ["StagingAcceptanceScript", "First Pilot Expansion Rollout Reuse Market Pilot Staging Acceptance Script", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-staging-acceptance-script", "Pilot staging acceptance script", "v847 first pilot expansion rollout reuse market pilot staging acceptance script"],
  ["RolePermissionMatrix", "First Pilot Expansion Rollout Reuse Market Pilot Role Permission Matrix", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-role-permission-matrix", "Pilot role permission matrix", "v848 first pilot expansion rollout reuse market pilot role permission matrix"],
  ["TenantDataImportContract", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Data Import Contract", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-data-import-contract", "Pilot tenant data import contract", "v849 first pilot expansion rollout reuse market pilot tenant data import contract"],
  ["ProductionBillingGuardContract", "First Pilot Expansion Rollout Reuse Market Pilot Production Billing Guard Contract", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-billing-guard-contract", "Pilot production billing guard contract", "v850 first pilot expansion rollout reuse market pilot production billing guard contract"],
  ["AuditExportBoundaryTest", "First Pilot Expansion Rollout Reuse Market Pilot Audit Export Boundary Test", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-audit-export-boundary-test", "Pilot audit export boundary test", "v851 first pilot expansion rollout reuse market pilot audit export boundary test"],
  ["SupportAccessConsoleDraft", "First Pilot Expansion Rollout Reuse Market Pilot Support Access Console Draft", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-support-access-console-draft", "Pilot support access console draft", "v852 first pilot expansion rollout reuse market pilot support access console draft"],
  ["TenantImportDryRunReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Import Dry-Run Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-import-dry-run-receipt", "Pilot tenant import dry-run receipt", "v853 first pilot expansion rollout reuse market pilot tenant import dry-run receipt"],
  ["ProductionPilotCutoverPlan", "First Pilot Expansion Rollout Reuse Market Pilot Production Pilot Cutover Plan", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-pilot-cutover-plan", "Pilot production cutover plan", "v854 first pilot expansion rollout reuse market pilot production pilot cutover plan"],
  ["ProductionEvidenceLocker", "First Pilot Expansion Rollout Reuse Market Pilot Production Evidence Locker", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-evidence-locker", "Pilot production evidence locker", "v855 first pilot expansion rollout reuse market pilot production evidence locker"],
  ["BillingActivationDrill", "First Pilot Expansion Rollout Reuse Market Pilot Billing Activation Drill", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-billing-activation-drill", "Pilot billing activation drill", "v856 first pilot expansion rollout reuse market pilot billing activation drill"],
  ["CustomerGoLiveReadinessReview", "First Pilot Expansion Rollout Reuse Market Pilot Customer Go-Live Readiness Review", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-go-live-readiness-review", "Pilot customer go-live readiness review", "v857 first pilot expansion rollout reuse market pilot customer go-live readiness review"],
  ["FirstPilotWeekOneSuccessBoard", "First Pilot Expansion Rollout Reuse Market Pilot First Pilot Week-One Success Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-pilot-week-one-success-board", "Pilot week-one success board", "v858 first pilot expansion rollout reuse market pilot first pilot week-one success board"],
  ["ProductionRollbackRehearsalReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Production Rollback Rehearsal Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-rollback-rehearsal-receipt", "Pilot production rollback rehearsal receipt", "v859 first pilot expansion rollout reuse market pilot production rollback rehearsal receipt"],
  ["FirstPilotOutcomeEvidencePack", "First Pilot Expansion Rollout Reuse Market Pilot First Pilot Outcome Evidence Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-pilot-outcome-evidence-pack", "Pilot outcome evidence pack", "v860 first pilot expansion rollout reuse market pilot first pilot outcome evidence pack"],
  ["ProductionSupportEscalationMap", "First Pilot Expansion Rollout Reuse Market Pilot Production Support Escalation Map", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-support-escalation-map", "Pilot support escalation map", "v861 first pilot expansion rollout reuse market pilot production support escalation map"],
  ["CustomerRenewalSignalBoard", "First Pilot Expansion Rollout Reuse Market Pilot Customer Renewal Signal Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-renewal-signal-board", "Pilot renewal signal board", "v862 first pilot expansion rollout reuse market pilot customer renewal signal board"],
  ["FirstPilotLearningReleaseGate", "First Pilot Expansion Rollout Reuse Market Pilot First Pilot Learning Release Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-pilot-learning-release-gate", "Pilot learning release gate", "v863 first pilot expansion rollout reuse market pilot first pilot learning release gate"],
  ["MultiCustomerLaunchReadinessMap", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Customer Launch Readiness Map", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-customer-launch-readiness-map", "Pilot multi-customer launch readiness map", "v864 first pilot expansion rollout reuse market pilot multi-customer launch readiness map"],
  ["BroaderMarketPilotPlan", "First Pilot Expansion Rollout Reuse Market Pilot Broader Market Pilot Plan", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-broader-market-pilot-plan", "Pilot broader market pilot plan", "v865 first pilot expansion rollout reuse market pilot broader market pilot plan"],
  ["CustomerSuccessOperatingRhythm", "First Pilot Expansion Rollout Reuse Market Pilot Customer Success Operating Rhythm", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-success-operating-rhythm", "Pilot customer success operating rhythm", "v866 first pilot expansion rollout reuse market pilot customer success operating rhythm"],
  ["TenantLaunchAutomationBacklog", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Launch Automation Backlog", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-launch-automation-backlog", "Pilot tenant launch automation backlog", "v867 first pilot expansion rollout reuse market pilot tenant launch automation backlog"],
  ["BillingEntitlementEnforcementMap", "First Pilot Expansion Rollout Reuse Market Pilot Billing Entitlement Enforcement Map", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-billing-entitlement-enforcement-map", "Pilot billing entitlement enforcement map", "v868 first pilot expansion rollout reuse market pilot billing entitlement enforcement map"],
  ["EvidenceStorageBackendContract", "First Pilot Expansion Rollout Reuse Market Pilot Evidence Storage Backend Contract", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-evidence-storage-backend-contract", "Pilot evidence storage backend contract", "v869 first pilot expansion rollout reuse market pilot evidence storage backend contract"],
  ["LaunchOperationsControlTower", "First Pilot Expansion Rollout Reuse Market Pilot Launch Operations Control Tower", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-operations-control-tower", "Pilot launch operations control tower", "v870 first pilot expansion rollout reuse market pilot launch operations control tower"],
  ["TenantSecurityReviewPack", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Security Review Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-security-review-pack", "Pilot tenant security review pack", "v871 first pilot expansion rollout reuse market pilot tenant security review pack"],
  ["BackendPilotCutoverChecklist", "First Pilot Expansion Rollout Reuse Market Pilot Backend Pilot Cutover Checklist", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-backend-pilot-cutover-checklist", "Pilot backend pilot cutover checklist", "v872 first pilot expansion rollout reuse market pilot backend pilot cutover checklist"],
  ["ProductionEvidenceApiContract", "First Pilot Expansion Rollout Reuse Market Pilot Production Evidence API Contract", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-evidence-api-contract", "Pilot production evidence API contract", "v873 first pilot expansion rollout reuse market pilot production evidence api contract"],
  ["TenantAdminLaunchConsole", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Admin Launch Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-admin-launch-console", "Pilot tenant admin launch console", "v874 first pilot expansion rollout reuse market pilot tenant admin launch console"],
  ["LaunchReadinessRehearsal", "First Pilot Expansion Rollout Reuse Market Pilot Launch Readiness Rehearsal", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-readiness-rehearsal", "Pilot launch readiness rehearsal", "v875 first pilot expansion rollout reuse market pilot launch readiness rehearsal"],
  ["CustomerMigrationRunbook", "First Pilot Expansion Rollout Reuse Market Pilot Customer Migration Runbook", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-migration-runbook", "Pilot customer migration runbook", "v876 first pilot expansion rollout reuse market pilot customer migration runbook"],
  ["ProductionOnboardingConsole", "First Pilot Expansion Rollout Reuse Market Pilot Production Onboarding Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-onboarding-console", "Pilot production onboarding console", "v877 first pilot expansion rollout reuse market pilot production onboarding console"],
  ["PilotRevenueActivationBoard", "First Pilot Expansion Rollout Reuse Market Pilot Revenue Activation Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-revenue-activation-board", "Pilot revenue activation board", "v878 first pilot expansion rollout reuse market pilot revenue activation board"],
  ["MultiTenantProductionBoundaryTest", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Tenant Production Boundary Test", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-tenant-production-boundary-test", "Pilot multi-tenant production boundary test", "v879 first pilot expansion rollout reuse market pilot multi-tenant production boundary test"],
  ["ProductionLaunchProofRoom", "First Pilot Expansion Rollout Reuse Market Pilot Production Launch Proof Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-launch-proof-room", "Pilot production launch proof room", "v880 first pilot expansion rollout reuse market pilot production launch proof room"],
  ["PilotSupportCommandCenter", "First Pilot Expansion Rollout Reuse Market Pilot Support Command Center", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-support-command-center", "Pilot support command center", "v881 first pilot expansion rollout reuse market pilot support command center"],
  ["CustomerValueRealizationBoard", "First Pilot Expansion Rollout Reuse Market Pilot Customer Value Realization Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-value-realization-board", "Pilot customer value realization board", "v882 first pilot expansion rollout reuse market pilot customer value realization board"],
  ["SponsorRenewalDecisionRoom", "First Pilot Expansion Rollout Reuse Market Pilot Sponsor Renewal Decision Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-sponsor-renewal-decision-room", "Pilot sponsor renewal decision room", "v883 first pilot expansion rollout reuse market pilot sponsor renewal decision room"],
  ["CountryLaunchReadinessPack", "First Pilot Expansion Rollout Reuse Market Pilot Country Launch Readiness Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-country-launch-readiness-pack", "Pilot country launch readiness pack", "v884 first pilot expansion rollout reuse market pilot country launch readiness pack"],
  ["RegionalPartnerOnboardingMap", "First Pilot Expansion Rollout Reuse Market Pilot Regional Partner Onboarding Map", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-regional-partner-onboarding-map", "Pilot regional partner onboarding map", "v885 first pilot expansion rollout reuse market pilot regional partner onboarding map"],
  ["MarketLaunchEvidenceLedger", "First Pilot Expansion Rollout Reuse Market Pilot Market Launch Evidence Ledger", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-market-launch-evidence-ledger", "Pilot market launch evidence ledger", "v886 first pilot expansion rollout reuse market pilot market launch evidence ledger"],
  ["GlobalScaleGuard", "First Pilot Expansion Rollout Reuse Market Pilot Global Scale Guard", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-scale-guard", "Pilot global scale guard", "v887 first pilot expansion rollout reuse market pilot global scale guard"],
  ["LiveCustomerRehearsalBoard", "First Pilot Expansion Rollout Reuse Market Pilot Live Customer Rehearsal Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-live-customer-rehearsal-board", "Pilot live customer rehearsal board", "v888 first pilot expansion rollout reuse market pilot live customer rehearsal board"],
  ["ProductionBackendConversionGate", "First Pilot Expansion Rollout Reuse Market Pilot Production Backend Conversion Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-backend-conversion-gate", "Pilot production backend conversion gate", "v889 first pilot expansion rollout reuse market pilot production backend conversion gate"],
  ["ProductionIntegrationPlanner", "First Pilot Expansion Rollout Reuse Market Pilot Production Integration Planner", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-integration-planner", "Pilot production integration planner", "v890 first pilot expansion rollout reuse market pilot production integration planner"],
  ["PilotTenantProvisioningDrill", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Provisioning Drill", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-provisioning-drill", "Pilot tenant provisioning drill", "v891 first pilot expansion rollout reuse market pilot tenant provisioning drill"],
  ["LaunchAutomationSafetyReview", "First Pilot Expansion Rollout Reuse Market Pilot Launch Automation Safety Review", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-automation-safety-review", "Pilot launch automation safety review", "v892 first pilot expansion rollout reuse market pilot launch automation safety review"],
  ["StagingDataMigrationReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Staging Data Migration Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-staging-data-migration-receipt", "Pilot staging data migration receipt", "v893 first pilot expansion rollout reuse market pilot staging data migration receipt"],
  ["FirstCustomerCutoverConsole", "First Pilot Expansion Rollout Reuse Market Pilot First Customer Cutover Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-customer-cutover-console", "Pilot first customer cutover console", "v894 first pilot expansion rollout reuse market pilot first customer cutover console"],
  ["LiveUsageTelemetryBoard", "First Pilot Expansion Rollout Reuse Market Pilot Live Usage Telemetry Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-live-usage-telemetry-board", "Pilot live usage telemetry board", "v895 first pilot expansion rollout reuse market pilot live usage telemetry board"],
  ["CustomerSuccessHandoffRoom", "First Pilot Expansion Rollout Reuse Market Pilot Customer Success Handoff Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-success-handoff-room", "Pilot customer success handoff room", "v896 first pilot expansion rollout reuse market pilot customer success handoff room"],
  ["ProductionRollbackConfidenceDrill", "First Pilot Expansion Rollout Reuse Market Pilot Production Rollback Confidence Drill", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-rollback-confidence-drill", "Pilot production rollback confidence drill", "v897 first pilot expansion rollout reuse market pilot production rollback confidence drill"],
  ["PilotBillingProofConsole", "First Pilot Expansion Rollout Reuse Market Pilot Billing Proof Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-billing-proof-console", "Pilot billing proof console", "v898 first pilot expansion rollout reuse market pilot billing proof console"],
  ["LaunchSupportSlaWatch", "First Pilot Expansion Rollout Reuse Market Pilot Launch Support SLA Watch", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-support-sla-watch", "Pilot launch support SLA watch", "v899 first pilot expansion rollout reuse market pilot launch support sla watch"],
  ["LaunchHealthCommandRoom", "First Pilot Expansion Rollout Reuse Market Pilot Launch Health Command Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-health-command-room", "Pilot launch health command room", "v900 first pilot expansion rollout reuse market pilot launch health command room"],
  ["OutcomeProofIntake", "First Pilot Expansion Rollout Reuse Market Pilot Outcome Proof Intake", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-outcome-proof-intake", "Pilot outcome proof intake", "v901 first pilot expansion rollout reuse market pilot outcome proof intake"],
  ["RenewalExpansionGate", "First Pilot Expansion Rollout Reuse Market Pilot Renewal Expansion Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-renewal-expansion-gate", "Pilot renewal expansion gate", "v902 first pilot expansion rollout reuse market pilot renewal expansion gate"],
  ["PilotAdminAuditTrail", "First Pilot Expansion Rollout Reuse Market Pilot Admin Audit Trail", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-admin-audit-trail", "Pilot admin audit trail", "v903 first pilot expansion rollout reuse market pilot admin audit trail"],
  ["ProductionReadinessEvidenceVault", "First Pilot Expansion Rollout Reuse Market Pilot Production Readiness Evidence Vault", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-readiness-evidence-vault", "Pilot production readiness evidence vault", "v904 first pilot expansion rollout reuse market pilot production readiness evidence vault"],
  ["WiderRolloutDecisionRoom", "First Pilot Expansion Rollout Reuse Market Pilot Wider Rollout Decision Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-wider-rollout-decision-room", "Pilot wider rollout decision room", "v905 first pilot expansion rollout reuse market pilot wider rollout decision room"],
  ["SecondCustomerReadinessPack", "First Pilot Expansion Rollout Reuse Market Pilot Second Customer Readiness Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-second-customer-readiness-pack", "Pilot second customer readiness pack", "v906 first pilot expansion rollout reuse market pilot second customer readiness pack"],
  ["GlobalLaunchControlGate", "First Pilot Expansion Rollout Reuse Market Pilot Global Launch Control Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-launch-control-gate", "Pilot global launch control gate", "v907 first pilot expansion rollout reuse market pilot global launch control gate"],
  ["ProductionBackendLaunchPacket", "First Pilot Expansion Rollout Reuse Market Pilot Production Backend Launch Packet", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-backend-launch-packet", "Pilot production backend launch packet", "v908 first pilot expansion rollout reuse market pilot production backend launch packet"],
  ["PilotRevenueProofBoard", "First Pilot Expansion Rollout Reuse Market Pilot Revenue Proof Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-revenue-proof-board", "Pilot revenue proof board", "v909 first pilot expansion rollout reuse market pilot revenue proof board"],
  ["InvestorProofPacket", "First Pilot Expansion Rollout Reuse Market Pilot Investor Proof Packet", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-investor-proof-packet", "Pilot investor proof packet", "v910 first pilot expansion rollout reuse market pilot investor proof packet"],
  ["CustomerReferenceStudio", "First Pilot Expansion Rollout Reuse Market Pilot Customer Reference Studio", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-reference-studio", "Pilot customer reference studio", "v911 first pilot expansion rollout reuse market pilot customer reference studio"],
  ["ProductionSupportOperatingConsole", "First Pilot Expansion Rollout Reuse Market Pilot Production Support Operating Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-support-operating-console", "Pilot production support operating console", "v912 first pilot expansion rollout reuse market pilot production support operating console"],
  ["LiveBillingReconciliationRoom", "First Pilot Expansion Rollout Reuse Market Pilot Live Billing Reconciliation Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-live-billing-reconciliation-room", "Pilot live billing reconciliation room", "v913 first pilot expansion rollout reuse market pilot live billing reconciliation room"],
  ["LaunchBoardReviewPacket", "First Pilot Expansion Rollout Reuse Market Pilot Launch Board Review Packet", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-board-review-packet", "Pilot launch board review packet", "v914 first pilot expansion rollout reuse market pilot launch board review packet"],
  ["CustomerScaleOperatingPlan", "First Pilot Expansion Rollout Reuse Market Pilot Customer Scale Operating Plan", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-scale-operating-plan", "Pilot customer scale operating plan", "v915 first pilot expansion rollout reuse market pilot customer scale operating plan"],
  ["ProductionObservabilityDesk", "First Pilot Expansion Rollout Reuse Market Pilot Production Observability Desk", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-observability-desk", "Pilot production observability desk", "v916 first pilot expansion rollout reuse market pilot production observability desk"],
  ["GlobalCountryPilotPack", "First Pilot Expansion Rollout Reuse Market Pilot Global Country Pilot Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-country-pilot-pack", "Pilot global country pilot pack", "v917 first pilot expansion rollout reuse market pilot global country pilot pack"],
  ["PartnerLaunchEnablementKit", "First Pilot Expansion Rollout Reuse Market Pilot Partner Launch Enablement Kit", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-partner-launch-enablement-kit", "Pilot partner launch enablement kit", "v918 first pilot expansion rollout reuse market pilot partner launch enablement kit"],
  ["PostLaunchLearningControlRoom", "First Pilot Expansion Rollout Reuse Market Pilot Post-Launch Learning Control Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-post-launch-learning-control-room", "Pilot post-launch learning control room", "v919 first pilot expansion rollout reuse market pilot post-launch learning control room"],
  ["GlobalExpansionOperatingRhythm", "First Pilot Expansion Rollout Reuse Market Pilot Global Expansion Operating Rhythm", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-expansion-operating-rhythm", "Pilot global expansion operating rhythm", "v920 first pilot expansion rollout reuse market pilot global expansion operating rhythm"],
  ["EnterpriseReadinessGate", "First Pilot Expansion Rollout Reuse Market Pilot Enterprise Readiness Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-enterprise-readiness-gate", "Pilot enterprise readiness gate", "v921 first pilot expansion rollout reuse market pilot enterprise readiness gate"],
  ["NetworkLearningSafetyBoard", "First Pilot Expansion Rollout Reuse Market Pilot Network Learning Safety Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-network-learning-safety-board", "Pilot network learning safety board", "v922 first pilot expansion rollout reuse market pilot network learning safety board"],
  ["TenantSafeFeedbackLoop", "First Pilot Expansion Rollout Reuse Market Pilot Tenant-Safe Feedback Loop", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-safe-feedback-loop", "Pilot tenant-safe feedback loop", "v923 first pilot expansion rollout reuse market pilot tenant-safe feedback loop"],
  ["LaunchToRenewalOperatingSystem", "First Pilot Expansion Rollout Reuse Market Pilot Launch-to-Renewal Operating System", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-to-renewal-operating-system", "Pilot launch-to-renewal operating system", "v924 first pilot expansion rollout reuse market pilot launch-to-renewal operating system"],
  ["RevenueRetentionControlRoom", "First Pilot Expansion Rollout Reuse Market Pilot Revenue Retention Control Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-revenue-retention-control-room", "Pilot revenue retention control room", "v925 first pilot expansion rollout reuse market pilot revenue retention control room"],
  ["GlobalPartnerScaleConsole", "First Pilot Expansion Rollout Reuse Market Pilot Global Partner Scale Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-partner-scale-console", "Pilot global partner scale console", "v926 first pilot expansion rollout reuse market pilot global partner scale console"],
  ["AiGovernanceEvidenceLayer", "First Pilot Expansion Rollout Reuse Market Pilot AI Governance Evidence Layer", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-ai-governance-evidence-layer", "Pilot AI governance evidence layer", "v927 first pilot expansion rollout reuse market pilot ai governance evidence layer"],
  ["CustomerSuccessAutomationLayer", "First Pilot Expansion Rollout Reuse Market Pilot Customer Success Automation Layer", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-success-automation-layer", "Pilot customer success automation layer", "v928 first pilot expansion rollout reuse market pilot customer success automation layer"],
  ["MultiCountryLaunchReadinessConsole", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Country Launch Readiness Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-country-launch-readiness-console", "Pilot multi-country launch readiness console", "v929 first pilot expansion rollout reuse market pilot multi-country launch readiness console"],
  ["EnterprisePilotCommandRoom", "First Pilot Expansion Rollout Reuse Market Pilot Enterprise Pilot Command Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-enterprise-pilot-command-room", "Pilot enterprise command room", "v930 first pilot expansion rollout reuse market pilot enterprise pilot command room"],
  ["TrustCenterPublicationPack", "First Pilot Expansion Rollout Reuse Market Pilot Trust Center Publication Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-trust-center-publication-pack", "Pilot trust center publication pack", "v931 first pilot expansion rollout reuse market pilot trust center publication pack"],
  ["ProductionLearningIntegrationGate", "First Pilot Expansion Rollout Reuse Market Pilot Production Learning Integration Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-learning-integration-gate", "Pilot production learning integration gate", "v932 first pilot expansion rollout reuse market pilot production learning integration gate"],
  ["BackendReadinessEvidenceRoom", "First Pilot Expansion Rollout Reuse Market Pilot Backend Readiness Evidence Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-backend-readiness-evidence-room", "Pilot backend readiness evidence room", "v933 first pilot expansion rollout reuse market pilot backend readiness evidence room"],
  ["CustomerPilotDayOneConsole", "First Pilot Expansion Rollout Reuse Market Pilot Customer Pilot Day-One Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-pilot-day-one-console", "Pilot customer day-one console", "v934 first pilot expansion rollout reuse market pilot customer pilot day-one console"],
  ["CustomerActivationScaleRoom", "First Pilot Expansion Rollout Reuse Market Pilot Customer Activation Scale Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-activation-scale-room", "Pilot customer activation scale room", "v935 first pilot expansion rollout reuse market pilot customer activation scale room"],
  ["ProductionBillingControlRoom", "First Pilot Expansion Rollout Reuse Market Pilot Production Billing Control Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-billing-control-room", "Pilot production billing control room", "v936 first pilot expansion rollout reuse market pilot production billing control room"],
  ["LiveSupportCommandCenter", "First Pilot Expansion Rollout Reuse Market Pilot Live Support Command Center", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-live-support-command-center", "Pilot live support command center", "v937 first pilot expansion rollout reuse market pilot live support command center"],
  ["TenantAdminOnboardingFlow", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Admin Onboarding Flow", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-admin-onboarding-flow", "Pilot tenant admin onboarding flow", "v938 first pilot expansion rollout reuse market pilot tenant admin onboarding flow"],
  ["LaunchProofReviewRoom", "First Pilot Expansion Rollout Reuse Market Pilot Launch Proof Review Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-proof-review-room", "Pilot launch proof review room", "v939 first pilot expansion rollout reuse market pilot launch proof review room"],
  ["SecurityReviewPacket", "First Pilot Expansion Rollout Reuse Market Pilot Security Review Packet", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-security-review-packet", "Pilot security review packet", "v940 first pilot expansion rollout reuse market pilot security review packet"],
  ["StagingEnvironmentMirror", "First Pilot Expansion Rollout Reuse Market Pilot Staging Environment Mirror", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-staging-environment-mirror", "Pilot staging environment mirror", "v941 first pilot expansion rollout reuse market pilot staging environment mirror"],
  ["PaidPilotAgreementDesk", "First Pilot Expansion Rollout Reuse Market Pilot Paid Pilot Agreement Desk", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-paid-pilot-agreement-desk", "Pilot paid pilot agreement desk", "v942 first pilot expansion rollout reuse market pilot paid pilot agreement desk"],
  ["PrivateBackendStarterPlan", "First Pilot Expansion Rollout Reuse Market Pilot Private Backend Starter Plan", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-private-backend-starter-plan", "Pilot private backend starter plan", "v943 first pilot expansion rollout reuse market pilot private backend starter plan"],
  ["PilotDataImportProof", "First Pilot Expansion Rollout Reuse Market Pilot Pilot Data Import Proof", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-pilot-data-import-proof", "Pilot data import proof", "v944 first pilot expansion rollout reuse market pilot pilot data import proof"],
  ["SecurityRemediationSprint", "First Pilot Expansion Rollout Reuse Market Pilot Security Remediation Sprint", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-security-remediation-sprint", "Pilot security remediation sprint", "v945 first pilot expansion rollout reuse market pilot security remediation sprint"],
  ["StagingSmokeReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Staging Smoke Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-staging-smoke-receipt", "Pilot staging smoke receipt", "v946 first pilot expansion rollout reuse market pilot staging smoke receipt"],
  ["CustomerGoLiveChecklist", "First Pilot Expansion Rollout Reuse Market Pilot Customer Go-Live Checklist", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-go-live-checklist", "Pilot customer go-live checklist", "v947 first pilot expansion rollout reuse market pilot customer go-live checklist"],
  ["PilotTrainingHandoff", "First Pilot Expansion Rollout Reuse Market Pilot Pilot Training Handoff", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-pilot-training-handoff", "Pilot training handoff", "v948 first pilot expansion rollout reuse market pilot pilot training handoff"],
  ["LivePilotEvidenceVault", "First Pilot Expansion Rollout Reuse Market Pilot Live Pilot Evidence Vault", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-live-pilot-evidence-vault", "Pilot live evidence vault", "v949 first pilot expansion rollout reuse market pilot live pilot evidence vault"],
  ["FirstWeekSuccessWatch", "First Pilot Expansion Rollout Reuse Market Pilot First Week Success Watch", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-week-success-watch", "Pilot first week success watch", "v950 first pilot expansion rollout reuse market pilot first week success watch"],
  ["SponsorLaunchReadout", "First Pilot Expansion Rollout Reuse Market Pilot Sponsor Launch Readout", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-sponsor-launch-readout", "Pilot sponsor launch readout", "v951 first pilot expansion rollout reuse market pilot sponsor launch readout"],
  ["RenewalSignalDesk", "First Pilot Expansion Rollout Reuse Market Pilot Renewal Signal Desk", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-renewal-signal-desk", "Pilot renewal signal desk", "v952 first pilot expansion rollout reuse market pilot renewal signal desk"],
  ["ProductionBackendTenantGate", "First Pilot Expansion Rollout Reuse Market Pilot Production Backend Tenant Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-backend-tenant-gate", "Pilot production backend tenant gate", "v953 first pilot expansion rollout reuse market pilot production backend tenant gate"],
  ["EvidenceUploadAuditStorageGate", "First Pilot Expansion Rollout Reuse Market Pilot Evidence Upload and Audit Storage Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-evidence-upload-audit-storage-gate", "Pilot evidence upload audit storage gate", "v954 first pilot expansion rollout reuse market pilot evidence upload and audit storage gate"],
  ["FirstPilotSupportSlaMonitor", "First Pilot Expansion Rollout Reuse Market Pilot First Pilot Support SLA Monitor", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-pilot-support-sla-monitor", "Pilot first support SLA monitor", "v955 first pilot expansion rollout reuse market pilot first pilot support sla monitor"],
  ["TenantAdminProductionOnboarding", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Admin Production Onboarding", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-admin-production-onboarding", "Pilot tenant admin production onboarding", "v956 first pilot expansion rollout reuse market pilot tenant admin production onboarding"],
  ["RenewalExpansionBoardPack", "First Pilot Expansion Rollout Reuse Market Pilot Renewal Expansion Board Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-renewal-expansion-board-pack", "Pilot renewal expansion board pack", "v957 first pilot expansion rollout reuse market pilot renewal expansion board pack"],
  ["ProductionEvidenceUploadPrototype", "First Pilot Expansion Rollout Reuse Market Pilot Production Evidence Upload Prototype", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-evidence-upload-prototype", "Pilot production evidence upload prototype", "v958 first pilot expansion rollout reuse market pilot production evidence upload prototype"],
  ["TenantAuditTrailViewer", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Audit Trail Viewer", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-audit-trail-viewer", "Pilot tenant audit trail viewer", "v959 first pilot expansion rollout reuse market pilot tenant audit trail viewer"],
  ["AccessPolicyEnforcementGate", "First Pilot Expansion Rollout Reuse Market Pilot Access Policy Enforcement Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-access-policy-enforcement-gate", "Pilot access policy enforcement gate", "v960 first pilot expansion rollout reuse market pilot access policy enforcement gate"],
  ["DataRetentionComplianceConsole", "First Pilot Expansion Rollout Reuse Market Pilot Data Retention Compliance Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-data-retention-compliance-console", "Pilot data retention compliance console", "v961 first pilot expansion rollout reuse market pilot data retention compliance console"],
  ["ProductionUsageTelemetryDesk", "First Pilot Expansion Rollout Reuse Market Pilot Production Usage Telemetry Desk", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-usage-telemetry-desk", "Pilot production usage telemetry desk", "v962 first pilot expansion rollout reuse market pilot production usage telemetry desk"],
  ["SupportTicketIntakePrototype", "First Pilot Expansion Rollout Reuse Market Pilot Support Ticket Intake Prototype", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-support-ticket-intake-prototype", "Pilot support ticket intake prototype", "v963 first pilot expansion rollout reuse market pilot support ticket intake prototype"],
  ["AuditExportCompliancePack", "First Pilot Expansion Rollout Reuse Market Pilot Audit Export and Compliance Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-audit-export-compliance-pack", "Pilot audit export compliance pack", "v964 first pilot expansion rollout reuse market pilot audit export and compliance pack"],
  ["ProductionIncidentResponseRunbook", "First Pilot Expansion Rollout Reuse Market Pilot Production Incident Response Runbook", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-incident-response-runbook", "Pilot production incident response runbook", "v965 first pilot expansion rollout reuse market pilot production incident response runbook"],
  ["CustomerHealthRenewalCockpit", "First Pilot Expansion Rollout Reuse Market Pilot Customer Health Renewal Cockpit", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-health-renewal-cockpit", "Pilot customer health renewal cockpit", "v966 first pilot expansion rollout reuse market pilot customer health renewal cockpit"],
  ["PrivateBackendExecutionStarter", "First Pilot Expansion Rollout Reuse Market Pilot Private Backend Execution Starter", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-private-backend-execution-starter", "Pilot private backend execution starter", "v967 first pilot expansion rollout reuse market pilot private backend execution starter"],
  ["FirstBackendApiContractPack", "First Pilot Expansion Rollout Reuse Market Pilot First Backend API Contract Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-backend-api-contract-pack", "Pilot first backend API contract pack", "v968 first pilot expansion rollout reuse market pilot first backend api contract pack"],
  ["StagingDeploymentSmokeConsole", "First Pilot Expansion Rollout Reuse Market Pilot Staging Deployment Smoke Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-staging-deployment-smoke-console", "Pilot staging deployment smoke console", "v969 first pilot expansion rollout reuse market pilot staging deployment smoke console"],
  ["PilotUserAcceptanceTestConsole", "First Pilot Expansion Rollout Reuse Market Pilot Pilot User Acceptance Test Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-pilot-user-acceptance-test-console", "Pilot user acceptance test console", "v970 first pilot expansion rollout reuse market pilot pilot user acceptance test console"],
  ["FirstBackendSecuritySmokeGate", "First Pilot Expansion Rollout Reuse Market Pilot First Backend Security Smoke Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-backend-security-smoke-gate", "Pilot first backend security smoke gate", "v971 first pilot expansion rollout reuse market pilot first backend security smoke gate"],
  ["ProductionLaunchDecisionBoard", "First Pilot Expansion Rollout Reuse Market Pilot Production Launch Decision Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-launch-decision-board", "Pilot production launch decision board", "v972 first pilot expansion rollout reuse market pilot production launch decision board"],
  ["BackendIssueImportSprintBoard", "First Pilot Expansion Rollout Reuse Market Pilot Backend Issue Import Sprint Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-backend-issue-import-sprint-board", "Pilot backend issue import sprint board", "v973 first pilot expansion rollout reuse market pilot backend issue import sprint board"],
  ["CustomerPilotGoLiveEvidencePack", "First Pilot Expansion Rollout Reuse Market Pilot Customer Pilot Go-Live Evidence Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-pilot-go-live-evidence-pack", "Pilot customer go-live evidence pack", "v974 first pilot expansion rollout reuse market pilot customer pilot go-live evidence pack"],
  ["DayOneSupportWatchConsole", "First Pilot Expansion Rollout Reuse Market Pilot Day-One Support Watch Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-day-one-support-watch-console", "Pilot day-one support watch console", "v975 first pilot expansion rollout reuse market pilot day-one support watch console"],
  ["BillingActivationEntitlementReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Billing Activation Entitlement Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-billing-activation-entitlement-receipt", "Pilot billing activation entitlement receipt", "v976 first pilot expansion rollout reuse market pilot billing activation entitlement receipt"],
  ["FirstLearningCloseoutReview", "First Pilot Expansion Rollout Reuse Market Pilot First Learning Closeout Review", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-learning-closeout-review", "Pilot first learning closeout review", "v977 first pilot expansion rollout reuse market pilot first learning closeout review"],
  ["PilotAdminFeedbackIntake", "First Pilot Expansion Rollout Reuse Market Pilot Pilot Admin Feedback Intake", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-pilot-admin-feedback-intake", "Pilot admin feedback intake", "v978 first pilot expansion rollout reuse market pilot pilot admin feedback intake"],
  ["LaunchMetricsEvidenceDashboard", "First Pilot Expansion Rollout Reuse Market Pilot Launch Metrics Evidence Dashboard", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-metrics-evidence-dashboard", "Pilot launch metrics evidence dashboard", "v979 first pilot expansion rollout reuse market pilot launch metrics evidence dashboard"],
  ["LaunchBoardSponsorReadoutPack", "First Pilot Expansion Rollout Reuse Market Pilot Launch Board Sponsor Readout Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-board-sponsor-readout-pack", "Pilot launch board sponsor readout pack", "v980 first pilot expansion rollout reuse market pilot launch board sponsor readout pack"],
  ["PilotRenewalDecisionSignal", "First Pilot Expansion Rollout Reuse Market Pilot Pilot Renewal Decision Signal", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-pilot-renewal-decision-signal", "Pilot renewal decision signal", "v981 first pilot expansion rollout reuse market pilot pilot renewal decision signal"],
  ["MultiCustomerExpansionReadinessGate", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Customer Expansion Readiness Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-customer-expansion-readiness-gate", "Pilot multi-customer expansion readiness gate", "v982 first pilot expansion rollout reuse market pilot multi-customer expansion readiness gate"],
  ["SecondCustomerPilotInviteDesk", "First Pilot Expansion Rollout Reuse Market Pilot Second Customer Pilot Invite Desk", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-second-customer-pilot-invite-desk", "Pilot second customer pilot invite desk", "v983 first pilot expansion rollout reuse market pilot second customer pilot invite desk"],
  ["ProductionTenantProvisioningProof", "First Pilot Expansion Rollout Reuse Market Pilot Production Tenant Provisioning Proof", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-tenant-provisioning-proof", "Pilot production tenant provisioning proof", "v984 first pilot expansion rollout reuse market pilot production tenant provisioning proof"],
  ["TenantAccessHandoffReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Access Handoff Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-access-handoff-receipt", "Pilot tenant access handoff receipt", "v985 first pilot expansion rollout reuse market pilot tenant access handoff receipt"],
  ["ProductionBillingReconciliationCheck", "First Pilot Expansion Rollout Reuse Market Pilot Production Billing Reconciliation Check", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-billing-reconciliation-check", "Pilot production billing reconciliation check", "v986 first pilot expansion rollout reuse market pilot production billing reconciliation check"],
  ["CustomerSuccessFirstWeekWatch", "First Pilot Expansion Rollout Reuse Market Pilot Customer Success First-Week Watch", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-success-first-week-watch", "Pilot customer success first-week watch", "v987 first pilot expansion rollout reuse market pilot customer success first-week watch"],
  ["LiveSupportIncidentDrill", "First Pilot Expansion Rollout Reuse Market Pilot Live Support Incident Drill", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-live-support-incident-drill", "Pilot live support incident drill", "v988 first pilot expansion rollout reuse market pilot live support incident drill"],
  ["TenantAuditExportReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Audit Export Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-audit-export-receipt", "Pilot tenant audit export receipt", "v989 first pilot expansion rollout reuse market pilot tenant audit export receipt"],
  ["ProductionCutoverRehearsalRoom", "First Pilot Expansion Rollout Reuse Market Pilot Production Cutover Rehearsal Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-cutover-rehearsal-room", "Pilot production cutover rehearsal room", "v990 first pilot expansion rollout reuse market pilot production cutover rehearsal room"],
  ["RealCustomerGoLiveChecklist", "First Pilot Expansion Rollout Reuse Market Pilot Real Customer Go-Live Checklist", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-real-customer-go-live-checklist", "Pilot real customer go-live checklist", "v991 first pilot expansion rollout reuse market pilot real customer go-live checklist"],
  ["LaunchRetrospectiveLearningGate", "First Pilot Expansion Rollout Reuse Market Pilot Launch Retrospective Learning Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-retrospective-learning-gate", "Pilot launch retrospective learning gate", "v992 first pilot expansion rollout reuse market pilot launch retrospective learning gate"],
  ["CustomerReferenceApprovalReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Customer Reference Approval Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-reference-approval-receipt", "Pilot customer reference approval receipt", "v993 first pilot expansion rollout reuse market pilot customer reference approval receipt"],
  ["ProductionMonitoringEvidenceBoard", "First Pilot Expansion Rollout Reuse Market Pilot Production Monitoring Evidence Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-monitoring-evidence-board", "Pilot production monitoring evidence board", "v994 first pilot expansion rollout reuse market pilot production monitoring evidence board"],
  ["FirstCustomerHealthScorecard", "First Pilot Expansion Rollout Reuse Market Pilot First Customer Health Scorecard", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-customer-health-scorecard", "Pilot first customer health scorecard", "v995 first pilot expansion rollout reuse market pilot first customer health scorecard"],
  ["OperationalRunbookAcceptanceReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Operational Runbook Acceptance Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-operational-runbook-acceptance-receipt", "Pilot operational runbook acceptance receipt", "v996 first pilot expansion rollout reuse market pilot operational runbook acceptance receipt"],
  ["PublicLaunchEvidenceGate", "First Pilot Expansion Rollout Reuse Market Pilot Public Launch Evidence Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-public-launch-evidence-gate", "Pilot public launch evidence gate", "v997 first pilot expansion rollout reuse market pilot public launch evidence gate"],
  ["FounderLaunchDecisionConsole", "First Pilot Expansion Rollout Reuse Market Pilot Founder Launch Decision Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-founder-launch-decision-console", "Pilot founder launch decision console", "v998 first pilot expansion rollout reuse market pilot founder launch decision console"],
  ["LaunchCandidateFreezeRoom", "First Pilot Expansion Rollout Reuse Market Pilot Launch Candidate Freeze Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-candidate-freeze-room", "Pilot launch candidate freeze room", "v999 first pilot expansion rollout reuse market pilot launch candidate freeze room"],
  ["LaunchReadinessLock", "First Pilot Expansion Rollout Reuse Market Pilot Launch Readiness Lock", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-readiness-lock", "Pilot launch readiness lock", "v1000 first pilot expansion rollout reuse market pilot launch readiness lock"],
  ["PublicLaunchDayBoard", "First Pilot Expansion Rollout Reuse Market Pilot Public Launch Day Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-public-launch-day-board", "Pilot public launch day board", "v1001 first pilot expansion rollout reuse market pilot public launch day board"],
  ["PostLaunchTrustMonitor", "First Pilot Expansion Rollout Reuse Market Pilot Post Launch Trust Monitor", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-post-launch-trust-monitor", "Pilot post launch trust monitor", "v1002 first pilot expansion rollout reuse market pilot post launch trust monitor"],
  ["FirstCustomerFeedbackLoop", "First Pilot Expansion Rollout Reuse Market Pilot First Customer Feedback Loop", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-customer-feedback-loop", "Pilot first customer feedback loop", "v1003 first pilot expansion rollout reuse market pilot first customer feedback loop"],
  ["LaunchLearningReuseApprovalRoom", "First Pilot Expansion Rollout Reuse Market Pilot Launch Learning Reuse Approval Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-learning-reuse-approval-room", "Pilot launch learning reuse approval room", "v1004 first pilot expansion rollout reuse market pilot launch learning reuse approval room"],
  ["MultiTenantReadinessGate", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Tenant Readiness Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-tenant-readiness-gate", "Pilot multi-tenant readiness gate", "v1005 first pilot expansion rollout reuse market pilot multi-tenant readiness gate"],
  ["CountryRolloutControlBoard", "First Pilot Expansion Rollout Reuse Market Pilot Country Rollout Control Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-country-rollout-control-board", "Pilot country rollout control board", "v1006 first pilot expansion rollout reuse market pilot country rollout control board"],
  ["LearningNetworkTrustLedger", "First Pilot Expansion Rollout Reuse Market Pilot Learning Network Trust Ledger", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-learning-network-trust-ledger", "Pilot learning network trust ledger", "v1007 first pilot expansion rollout reuse market pilot learning network trust ledger"],
  ["TenantConsentAndAnonymizationStudio", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Consent and Anonymization Studio", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-consent-and-anonymization-studio", "Pilot tenant consent and anonymization studio", "v1008 first pilot expansion rollout reuse market pilot tenant consent and anonymization studio"],
  ["ReuseLearningPolicyEnforcementRoom", "First Pilot Expansion Rollout Reuse Market Pilot Reuse Learning Policy Enforcement Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-reuse-learning-policy-enforcement-room", "Pilot reuse learning policy enforcement room", "v1009 first pilot expansion rollout reuse market pilot reuse learning policy enforcement room"],
  ["MultiOrganizationTrustCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Organization Trust Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-organization-trust-council", "Pilot multi-organization trust council", "v1010 first pilot expansion rollout reuse market pilot multi-organization trust council"],
  ["CountryComplianceLaunchPack", "First Pilot Expansion Rollout Reuse Market Pilot Country Compliance Launch Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-country-compliance-launch-pack", "Pilot country compliance launch pack", "v1011 first pilot expansion rollout reuse market pilot country compliance launch pack"],
  ["ReinforcementOutcomeGuardrail", "First Pilot Expansion Rollout Reuse Market Pilot Reinforcement Outcome Guardrail", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-reinforcement-outcome-guardrail", "Pilot reinforcement outcome guardrail", "v1012 first pilot expansion rollout reuse market pilot reinforcement outcome guardrail"],
  ["TenantPolicySimulator", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Policy Simulator", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-policy-simulator", "Pilot tenant policy simulator", "v1013 first pilot expansion rollout reuse market pilot tenant policy simulator"],
  ["LiveLearningAuditConsole", "First Pilot Expansion Rollout Reuse Market Pilot Live Learning Audit Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-live-learning-audit-console", "Pilot live learning audit console", "v1014 first pilot expansion rollout reuse market pilot live learning audit console"],
  ["CustomerEvidenceApiGate", "First Pilot Expansion Rollout Reuse Market Pilot Customer Evidence API Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-evidence-api-gate", "Pilot customer evidence API gate", "v1015 first pilot expansion rollout reuse market pilot customer evidence api gate"],
  ["TenantBillingEnforcementConsole", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Billing Enforcement Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-billing-enforcement-console", "Pilot tenant billing enforcement console", "v1016 first pilot expansion rollout reuse market pilot tenant billing enforcement console"],
  ["ProductionLearningRollbackDrill", "First Pilot Expansion Rollout Reuse Market Pilot Production Learning Rollback Drill", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-learning-rollback-drill", "Pilot production learning rollback drill", "v1017 first pilot expansion rollout reuse market pilot production learning rollback drill"],
  ["PilotSupportIncidentCommand", "First Pilot Expansion Rollout Reuse Market Pilot Support Incident Command", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-support-incident-command", "Pilot support incident command", "v1018 first pilot expansion rollout reuse market pilot support incident command"],
  ["RealLaunchReadinessEvidenceScore", "First Pilot Expansion Rollout Reuse Market Pilot Real Launch Readiness Evidence Score", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-real-launch-readiness-evidence-score", "Pilot real launch readiness evidence score", "v1019 first pilot expansion rollout reuse market pilot real launch readiness evidence score"],
  ["PrivateBackendCutoverBoard", "First Pilot Expansion Rollout Reuse Market Pilot Private Backend Cutover Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-private-backend-cutover-board", "Pilot private backend cutover board", "v1020 first pilot expansion rollout reuse market pilot private backend cutover board"],
  ["FirstPayingTenantReadinessRoom", "First Pilot Expansion Rollout Reuse Market Pilot First Paying Tenant Readiness Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-paying-tenant-readiness-room", "Pilot first paying tenant readiness room", "v1021 first pilot expansion rollout reuse market pilot first paying tenant readiness room"],
  ["ProductionLaunchCouncilSignoff", "First Pilot Expansion Rollout Reuse Market Pilot Production Launch Council Signoff", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-launch-council-signoff", "Pilot production launch council signoff", "v1022 first pilot expansion rollout reuse market pilot production launch council signoff"],
  ["TenantDataMigrationRehearsal", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Data Migration Rehearsal", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-data-migration-rehearsal", "Pilot tenant data migration rehearsal", "v1023 first pilot expansion rollout reuse market pilot tenant data migration rehearsal"],
  ["CustomerOnboardingDay0Command", "First Pilot Expansion Rollout Reuse Market Pilot Customer Onboarding Day-0 Command", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-onboarding-day-0-command", "Pilot customer onboarding Day-0 command", "v1024 first pilot expansion rollout reuse market pilot customer onboarding day-0 command"],
  ["TenantHealthMonitor", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Health Monitor", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-health-monitor", "Pilot tenant health monitor", "v1025 first pilot expansion rollout reuse market pilot tenant health monitor"],
  ["LaunchRevenueProofLedger", "First Pilot Expansion Rollout Reuse Market Pilot Launch Revenue Proof Ledger", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-revenue-proof-ledger", "Pilot launch revenue proof ledger", "v1026 first pilot expansion rollout reuse market pilot launch revenue proof ledger"],
  ["CustomerSuccessDay0HandoffRoom", "First Pilot Expansion Rollout Reuse Market Pilot Customer Success Day-0 Handoff Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-success-day-0-handoff-room", "Pilot customer success Day-0 handoff room", "v1027 first pilot expansion rollout reuse market pilot customer success day-0 handoff room"],
  ["ProductionSecurityEvidencePack", "First Pilot Expansion Rollout Reuse Market Pilot Production Security Evidence Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-security-evidence-pack", "Pilot production security evidence pack", "v1028 first pilot expansion rollout reuse market pilot production security evidence pack"],
  ["MultiTenantExpansionApprovalGate", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Tenant Expansion Approval Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-tenant-expansion-approval-gate", "Pilot multi-tenant expansion approval gate", "v1029 first pilot expansion rollout reuse market pilot multi-tenant expansion approval gate"],
  ["MultiTenantProvisioningRunbook", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Tenant Provisioning Runbook", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-tenant-provisioning-runbook", "Pilot multi-tenant provisioning runbook", "v1030 first pilot expansion rollout reuse market pilot multi-tenant provisioning runbook"],
  ["LaunchSupportScaleDesk", "First Pilot Expansion Rollout Reuse Market Pilot Launch Support Scale Desk", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-support-scale-desk", "Pilot launch support scale desk", "v1031 first pilot expansion rollout reuse market pilot launch support scale desk"],
  ["GlobalPilotEvidencePassport", "First Pilot Expansion Rollout Reuse Market Pilot Global Pilot Evidence Passport", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-pilot-evidence-passport", "Pilot global evidence passport", "v1032 first pilot expansion rollout reuse market pilot global pilot evidence passport"],
  ["TenantIsolationSmokeTest", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Isolation Smoke Test", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-isolation-smoke-test", "Pilot tenant isolation smoke test", "v1033 first pilot expansion rollout reuse market pilot tenant isolation smoke test"],
  ["LiveBillingReconciliationDesk", "First Pilot Expansion Rollout Reuse Market Pilot Live Billing Reconciliation Desk", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-live-billing-reconciliation-desk", "Pilot live billing reconciliation desk", "v1034 first pilot expansion rollout reuse market pilot live billing reconciliation desk"],
  ["TenantOnboardingAutomationQueue", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Onboarding Automation Queue", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-onboarding-automation-queue", "Pilot tenant onboarding automation queue", "v1035 first pilot expansion rollout reuse market pilot tenant onboarding automation queue"],
  ["SupportKnowledgeBaseSeed", "First Pilot Expansion Rollout Reuse Market Pilot Support Knowledge Base Seed", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-support-knowledge-base-seed", "Pilot support knowledge base seed", "v1036 first pilot expansion rollout reuse market pilot support knowledge base seed"],
  ["ExpansionRenewalSignalBoard", "First Pilot Expansion Rollout Reuse Market Pilot Expansion Renewal Signal Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-expansion-renewal-signal-board", "Pilot expansion renewal signal board", "v1037 first pilot expansion rollout reuse market pilot expansion renewal signal board"],
  ["ProductionTenantSetupReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Production Tenant Setup Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-tenant-setup-receipt", "Pilot production tenant setup receipt", "v1038 first pilot expansion rollout reuse market pilot production tenant setup receipt"],
  ["PilotBillingExceptionResolver", "First Pilot Expansion Rollout Reuse Market Pilot Billing Exception Resolver", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-pilot-billing-exception-resolver", "Pilot billing exception resolver", "v1039 first pilot expansion rollout reuse market pilot billing exception resolver"],
  ["FinanceCloseoutEvidencePack", "First Pilot Expansion Rollout Reuse Market Pilot Finance Closeout Evidence Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-finance-closeout-evidence-pack", "Pilot finance closeout evidence pack", "v1040 first pilot expansion rollout reuse market pilot finance closeout evidence pack"],
  ["CustomerSuccessRenewalAutopilotQueue", "First Pilot Expansion Rollout Reuse Market Pilot Customer Success Renewal Autopilot Queue", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-success-renewal-autopilot-queue", "Pilot customer success renewal autopilot queue", "v1041 first pilot expansion rollout reuse market pilot customer success renewal autopilot queue"],
  ["MultiTenantExpansionReadinessReview", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Tenant Expansion Readiness Review", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-tenant-expansion-readiness-review", "Pilot multi-tenant expansion readiness review", "v1042 first pilot expansion rollout reuse market pilot multi-tenant expansion readiness review"],
  ["CountryLaunchComplianceChecklist", "First Pilot Expansion Rollout Reuse Market Pilot Country Launch Compliance Checklist", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-country-launch-compliance-checklist", "Pilot country launch compliance checklist", "v1043 first pilot expansion rollout reuse market pilot country launch compliance checklist"],
  ["TenantHealthRenewalForecast", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Health Renewal Forecast", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-health-renewal-forecast", "Pilot tenant health renewal forecast", "v1044 first pilot expansion rollout reuse market pilot tenant health renewal forecast"],
  ["RegionalPartnerRolloutDesk", "First Pilot Expansion Rollout Reuse Market Pilot Regional Partner Rollout Desk", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-regional-partner-rollout-desk", "Pilot regional partner rollout desk", "v1045 first pilot expansion rollout reuse market pilot regional partner rollout desk"],
  ["EnterpriseAuditEvidenceVault", "First Pilot Expansion Rollout Reuse Market Pilot Enterprise Audit Evidence Vault", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-enterprise-audit-evidence-vault", "Pilot enterprise audit evidence vault", "v1046 first pilot expansion rollout reuse market pilot enterprise audit evidence vault"],
  ["CustomerReferenceProofStudio", "First Pilot Expansion Rollout Reuse Market Pilot Customer Reference Proof Studio", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-reference-proof-studio", "Pilot customer reference proof studio", "v1047 first pilot expansion rollout reuse market pilot customer reference proof studio"],
  ["ExpansionPricingGovernanceRoom", "First Pilot Expansion Rollout Reuse Market Pilot Expansion Pricing Governance Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-expansion-pricing-governance-room", "Pilot expansion pricing governance room", "v1048 first pilot expansion rollout reuse market pilot expansion pricing governance room"],
  ["RenewalContractHandoffPack", "First Pilot Expansion Rollout Reuse Market Pilot Renewal Contract Handoff Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-renewal-contract-handoff-pack", "Pilot renewal contract handoff pack", "v1049 first pilot expansion rollout reuse market pilot renewal contract handoff pack"],
  ["RegionalPartnerOperationsRoom", "First Pilot Expansion Rollout Reuse Market Pilot Regional Partner Operations Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-regional-partner-operations-room", "Pilot regional partner operations room", "v1050 first pilot expansion rollout reuse market pilot regional partner operations room"],
  ["EnterpriseSecurityQuestionnaireDesk", "First Pilot Expansion Rollout Reuse Market Pilot Enterprise Security Questionnaire Desk", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-enterprise-security-questionnaire-desk", "Pilot enterprise security questionnaire desk", "v1051 first pilot expansion rollout reuse market pilot enterprise security questionnaire desk"],
  ["RenewalSignatureReadinessRoom", "First Pilot Expansion Rollout Reuse Market Pilot Renewal Signature Readiness Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-renewal-signature-readiness-room", "Pilot renewal signature readiness room", "v1052 first pilot expansion rollout reuse market pilot renewal signature readiness room"],
  ["LaunchCustomerSuccessSlaConsole", "First Pilot Expansion Rollout Reuse Market Pilot Launch Customer Success SLA Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-customer-success-sla-console", "Pilot launch customer success SLA console", "v1053 first pilot expansion rollout reuse market pilot launch customer success sla console"],
  ["MultiCountryPilotGovernancePack", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Country Pilot Governance Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-country-pilot-governance-pack", "Pilot multi-country governance pack", "v1054 first pilot expansion rollout reuse market pilot multi-country pilot governance pack"],
  ["ProductionIncidentResponseDrill", "First Pilot Expansion Rollout Reuse Market Pilot Production Incident Response Drill", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-incident-response-drill", "Pilot production incident response drill", "v1055 first pilot expansion rollout reuse market pilot production incident response drill"],
  ["CustomerOnboardingEvidencePortal", "First Pilot Expansion Rollout Reuse Market Pilot Customer Onboarding Evidence Portal", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-onboarding-evidence-portal", "Pilot customer onboarding evidence portal", "v1056 first pilot expansion rollout reuse market pilot customer onboarding evidence portal"],
  ["ExpansionRevenueForecastBoard", "First Pilot Expansion Rollout Reuse Market Pilot Expansion Revenue Forecast Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-expansion-revenue-forecast-board", "Pilot expansion revenue forecast board", "v1057 first pilot expansion rollout reuse market pilot expansion revenue forecast board"],
  ["LaunchOperationsReadinessCockpit", "First Pilot Expansion Rollout Reuse Market Pilot Launch Operations Readiness Cockpit", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-operations-readiness-cockpit", "Pilot launch operations readiness cockpit", "v1058 first pilot expansion rollout reuse market pilot launch operations readiness cockpit"],
  ["CountryRevenueGovernanceLedger", "First Pilot Expansion Rollout Reuse Market Pilot Country Revenue Governance Ledger", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-country-revenue-governance-ledger", "Pilot country revenue governance ledger", "v1059 first pilot expansion rollout reuse market pilot country revenue governance ledger"],
  ["LaunchDecisionAuditRoom", "First Pilot Expansion Rollout Reuse Market Pilot Launch Decision Audit Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-decision-audit-room", "Pilot launch decision audit room", "v1060 first pilot expansion rollout reuse market pilot launch decision audit room"],
  ["CustomerReferenceRevenueProofPack", "First Pilot Expansion Rollout Reuse Market Pilot Customer Reference Revenue Proof Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-reference-revenue-proof-pack", "Pilot customer reference revenue proof pack", "v1061 first pilot expansion rollout reuse market pilot customer reference revenue proof pack"],
  ["GlobalPartnerExpansionControlTower", "First Pilot Expansion Rollout Reuse Market Pilot Global Partner Expansion Control Tower", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-partner-expansion-control-tower", "Pilot global partner expansion control tower", "v1062 first pilot expansion rollout reuse market pilot global partner expansion control tower"],
  ["ProductionSupportEvidenceConsole", "First Pilot Expansion Rollout Reuse Market Pilot Production Support Evidence Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-support-evidence-console", "Pilot production support evidence console", "v1063 first pilot expansion rollout reuse market pilot production support evidence console"],
  ["FirstLiveCustomerRenewalCommandRoom", "First Pilot Expansion Rollout Reuse Market Pilot First Live Customer Renewal Command Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-live-customer-renewal-command-room", "Pilot first live customer renewal command room", "v1064 first pilot expansion rollout reuse market pilot first live customer renewal command room"],
  ["CustomerRevenueExpansionApprovalGate", "First Pilot Expansion Rollout Reuse Market Pilot Customer Revenue Expansion Approval Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-revenue-expansion-approval-gate", "Pilot customer revenue expansion approval gate", "v1065 first pilot expansion rollout reuse market pilot customer revenue expansion approval gate"],
  ["GlobalRolloutComplianceEvidencePack", "First Pilot Expansion Rollout Reuse Market Pilot Global Rollout Compliance Evidence Pack", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-rollout-compliance-evidence-pack", "Pilot global rollout compliance evidence pack", "v1066 first pilot expansion rollout reuse market pilot global rollout compliance evidence pack"],
  ["LaunchLearningMonetizationLedger", "First Pilot Expansion Rollout Reuse Market Pilot Launch Learning Monetization Ledger", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-learning-monetization-ledger", "Pilot launch learning monetization ledger", "v1067 first pilot expansion rollout reuse market pilot launch learning monetization ledger"],
  ["TenantBillingActivationReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Tenant Billing Activation Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-tenant-billing-activation-receipt", "Pilot tenant billing activation receipt", "v1068 first pilot expansion rollout reuse market pilot tenant billing activation receipt"],
  ["ProductionCustomerHealthControlRoom", "First Pilot Expansion Rollout Reuse Market Pilot Production Customer Health Control Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-customer-health-control-room", "Pilot production customer health control room", "v1069 first pilot expansion rollout reuse market pilot production customer health control room"],
  ["CustomerSuccessRenewalBoard", "First Pilot Expansion Rollout Reuse Market Pilot Customer Success Renewal Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-success-renewal-board", "Pilot customer success renewal board", "v1070 first pilot expansion rollout reuse market pilot customer success renewal board"],
  ["PartnerRevenueSharingRoom", "First Pilot Expansion Rollout Reuse Market Pilot Partner Revenue Sharing Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-partner-revenue-sharing-room", "Pilot partner revenue sharing room", "v1071 first pilot expansion rollout reuse market pilot partner revenue sharing room"],
  ["PublicLaunchEvidenceSeal", "First Pilot Expansion Rollout Reuse Market Pilot Public Launch Evidence Seal", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-public-launch-evidence-seal", "Pilot public launch evidence seal", "v1072 first pilot expansion rollout reuse market pilot public launch evidence seal"],
  ["LiveTenantContractActivationRoom", "First Pilot Expansion Rollout Reuse Market Pilot Live Tenant Contract Activation Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-live-tenant-contract-activation-room", "Pilot live tenant contract activation room", "v1073 first pilot expansion rollout reuse market pilot live tenant contract activation room"],
  ["ProductionPilotCloseoutCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Production Pilot Closeout Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-pilot-closeout-council", "Pilot production pilot closeout council", "v1074 first pilot expansion rollout reuse market pilot production pilot closeout council"],
  ["PublicLaunchHardeningBoard", "First Pilot Expansion Rollout Reuse Market Pilot Public Launch Hardening Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-public-launch-hardening-board", "Pilot public launch hardening board", "v1075 first pilot expansion rollout reuse market pilot public launch hardening board"],
  ["FounderLaunchNarrativeRoom", "First Pilot Expansion Rollout Reuse Market Pilot Founder Launch Narrative Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-founder-launch-narrative-room", "Pilot founder launch narrative room", "v1076 first pilot expansion rollout reuse market pilot founder launch narrative room"],
  ["LaunchOperationsMemoryVault", "First Pilot Expansion Rollout Reuse Market Pilot Launch Operations Memory Vault", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-operations-memory-vault", "Pilot launch operations memory vault", "v1077 first pilot expansion rollout reuse market pilot launch operations memory vault"],
  ["CustomerOnboardingProofRoom", "First Pilot Expansion Rollout Reuse Market Pilot Customer Onboarding Proof Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-onboarding-proof-room", "Pilot customer onboarding proof room", "v1078 first pilot expansion rollout reuse market pilot customer onboarding proof room"],
  ["ProductionRollbackAssuranceConsole", "First Pilot Expansion Rollout Reuse Market Pilot Production Rollback Assurance Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-rollback-assurance-console", "Pilot production rollback assurance console", "v1079 first pilot expansion rollout reuse market pilot production rollback assurance console"],
  ["LaunchPricingConfidenceBoard", "First Pilot Expansion Rollout Reuse Market Pilot Launch Pricing Confidence Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-pricing-confidence-board", "Pilot launch pricing confidence board", "v1080 first pilot expansion rollout reuse market pilot launch pricing confidence board"],
  ["CustomerMigrationRunbookRoom", "First Pilot Expansion Rollout Reuse Market Pilot Customer Migration Runbook Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-migration-runbook-room", "Pilot customer migration runbook room", "v1081 first pilot expansion rollout reuse market pilot customer migration runbook room"],
  ["MultiCountryReadinessGate", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Country Readiness Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-country-readiness-gate", "Pilot multi-country readiness gate", "v1082 first pilot expansion rollout reuse market pilot multi-country readiness gate"],
  ["ProductionSecurityEvidenceLocker", "First Pilot Expansion Rollout Reuse Market Pilot Production Security Evidence Locker", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-security-evidence-locker", "Pilot production security evidence locker", "v1083 first pilot expansion rollout reuse market pilot production security evidence locker"],
  ["FirstPaidCustomerActivationConsole", "First Pilot Expansion Rollout Reuse Market Pilot First Paid Customer Activation Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-paid-customer-activation-console", "Pilot first paid customer activation console", "v1084 first pilot expansion rollout reuse market pilot first paid customer activation console"],
  ["BoardLaunchAuthorizationRoom", "First Pilot Expansion Rollout Reuse Market Pilot Board Launch Authorization Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-board-launch-authorization-room", "Pilot board launch authorization room", "v1085 board launch authorization room"],
  ["ProductTrustCenterDraft", "First Pilot Expansion Rollout Reuse Market Pilot Product Trust Center Draft", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-product-trust-center-draft", "Pilot product trust center draft", "v1086 product trust center draft"],
  ["FounderSalesMotionConsole", "First Pilot Expansion Rollout Reuse Market Pilot Founder Sales Motion Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-founder-sales-motion-console", "Pilot founder sales motion console", "v1087 founder sales motion console"],
  ["FirstCustomerSuccessPlaybook", "First Pilot Expansion Rollout Reuse Market Pilot First Customer Success Playbook", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-customer-success-playbook", "Pilot first customer success playbook", "v1088 first customer success playbook"],
  ["LaunchMetricsControlRoom", "First Pilot Expansion Rollout Reuse Market Pilot Launch Metrics Control Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-metrics-control-room", "Pilot launch metrics control room", "v1089 launch metrics control room"],
  ["PaidCustomerRenewalWatchRoom", "First Pilot Expansion Rollout Reuse Market Pilot Paid Customer Renewal Watch Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-paid-customer-renewal-watch-room", "Pilot paid customer renewal watch room", "v1090 paid customer renewal watch room"],
  ["LaunchPartnerEnablementKit", "First Pilot Expansion Rollout Reuse Market Pilot Launch Partner Enablement Kit", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-partner-enablement-kit", "Pilot launch partner enablement kit", "v1091 launch partner enablement kit"],
  ["ProductionSupportRhythmConsole", "First Pilot Expansion Rollout Reuse Market Pilot Production Support Rhythm Console", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-support-rhythm-console", "Pilot production support rhythm console", "v1092 production support rhythm console"],
  ["ProductTrustCenterPublicationGate", "First Pilot Expansion Rollout Reuse Market Pilot Product Trust Center Publication Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-product-trust-center-publication-gate", "Pilot product trust center publication gate", "v1093 product trust center publication gate"],
  ["LaunchEconomicsReviewBoard", "First Pilot Expansion Rollout Reuse Market Pilot Launch Economics Review Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-economics-review-board", "Pilot launch economics review board", "v1094 launch economics review board"],
  ["PaidCustomerReferenceConsentRoom", "First Pilot Expansion Rollout Reuse Market Pilot Paid Customer Reference Consent Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-paid-customer-reference-consent-room", "Pilot paid customer reference consent room", "v1095 paid customer reference consent room"],
  ["LaunchPortfolioHealthBoard", "First Pilot Expansion Rollout Reuse Market Pilot Launch Portfolio Health Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-launch-portfolio-health-board", "Pilot launch portfolio health board", "v1096 launch portfolio health board"],
  ["ExpansionCapacityGate", "First Pilot Expansion Rollout Reuse Market Pilot Expansion Capacity Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-expansion-capacity-gate", "Pilot expansion capacity gate", "v1097 expansion capacity gate"],
  ["CostToServeControlRoom", "First Pilot Expansion Rollout Reuse Market Pilot Cost-to-Serve Control Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-cost-to-serve-control-room", "Pilot cost-to-serve control room", "v1098 cost-to-serve control room"],
  ["ScaleAuthorizationCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Scale Authorization Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-scale-authorization-council", "Pilot scale authorization council", "v1099 scale authorization council"],
  ["ProductionBackendFoundationBlueprint", "First Pilot Expansion Rollout Reuse Market Pilot Production Backend Foundation Blueprint", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-backend-foundation-blueprint", "Pilot production backend foundation blueprint", "v1100 production backend foundation blueprint"],
  ["AuthenticationAndTenantIsolationGate", "First Pilot Expansion Rollout Reuse Market Pilot Authentication and Tenant Isolation Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-authentication-and-tenant-isolation-gate", "Pilot authentication and tenant isolation gate", "v1101 authentication and tenant isolation gate"],
  ["PersistentDataMigrationRehearsal", "First Pilot Expansion Rollout Reuse Market Pilot Persistent Data Migration Rehearsal", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-persistent-data-migration-rehearsal", "Pilot persistent data migration rehearsal", "v1102 persistent data migration rehearsal"],
  ["LiveBillingIntegrationControl", "First Pilot Expansion Rollout Reuse Market Pilot Live Billing Integration Control", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-live-billing-integration-control", "Pilot live billing integration control", "v1103 live billing integration control"],
  ["StagingEnvironmentReadinessCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Staging Environment Readiness Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-staging-environment-readiness-council", "Pilot staging environment readiness council", "v1104 staging environment readiness council"],
  ["ProductionObservabilityCommandRoom", "First Pilot Expansion Rollout Reuse Market Pilot Production Observability Command Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-observability-command-room", "Pilot production observability command room", "v1105 production observability command room"],
  ["CustomerDataBackupAndRecoveryGate", "First Pilot Expansion Rollout Reuse Market Pilot Customer Data Backup and Recovery Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-data-backup-and-recovery-gate", "Pilot customer data backup and recovery gate", "v1106 customer data backup and recovery gate"],
  ["FirstTenantCutoverRehearsal", "First Pilot Expansion Rollout Reuse Market Pilot First Tenant Cutover Rehearsal", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-tenant-cutover-rehearsal", "Pilot first tenant cutover rehearsal", "v1107 first tenant cutover rehearsal"],
  ["ProductionIncidentAndRollbackExercise", "First Pilot Expansion Rollout Reuse Market Pilot Production Incident and Rollback Exercise", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-incident-and-rollback-exercise", "Pilot production incident and rollback exercise", "v1108 production incident and rollback exercise"],
  ["FirstCustomerLaunchAuthorizationBoard", "First Pilot Expansion Rollout Reuse Market Pilot First Customer Launch Authorization Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-customer-launch-authorization-board", "Pilot first customer launch authorization board", "v1109 first customer launch authorization board"],
  ["FirstCustomerProductionLaunchRoom", "First Pilot Expansion Rollout Reuse Market Pilot First Customer Production Launch Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-customer-production-launch-room", "Pilot first customer production launch room", "v1110 first customer production launch room"],
  ["PostLaunchReliabilityWatch", "First Pilot Expansion Rollout Reuse Market Pilot Post-Launch Reliability Watch", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-post-launch-reliability-watch", "Pilot post-launch reliability watch", "v1111 post launch reliability watch"],
  ["CustomerAdoptionAndValueReceipt", "First Pilot Expansion Rollout Reuse Market Pilot Customer Adoption and Value Receipt", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-adoption-and-value-receipt", "Pilot customer adoption and value receipt", "v1112 customer adoption and value receipt"],
  ["CustomerSponsor30DayReview", "First Pilot Expansion Rollout Reuse Market Pilot Customer Sponsor 30-Day Review", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-sponsor-30-day-review", "Pilot customer sponsor 30-day review", "v1113 customer sponsor 30 day review"],
  ["FirstRenewalReadinessGate", "First Pilot Expansion Rollout Reuse Market Pilot First Renewal Readiness Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-renewal-readiness-gate", "Pilot first renewal readiness gate", "v1114 first renewal readiness gate"],
  ["FirstCustomerRenewalDecisionRoom", "First Pilot Expansion Rollout Reuse Market Pilot First Customer Renewal Decision Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-customer-renewal-decision-room", "Pilot first customer renewal decision room", "v1115 first customer renewal decision room", ["Renewal evidence bundle","Commercial terms","Sponsor intent","Service commitments","Approval path","Negotiation boundary","Renewal close plan","Decision receipt"]],
  ["CustomerExpansionOpportunityBoard", "First Pilot Expansion Rollout Reuse Market Pilot Customer Expansion Opportunity Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-expansion-opportunity-board", "Pilot customer expansion opportunity board", "v1116 customer expansion opportunity board", ["User demand","Workflow demand","Business-unit fit","Expansion value case","Service capacity","Commercial shape","Expansion sponsor","Opportunity receipt"]],
  ["ReferenceCustomerApprovalGate", "First Pilot Expansion Rollout Reuse Market Pilot Reference Customer Approval Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-reference-customer-approval-gate", "Pilot reference customer approval gate", "v1117 reference customer approval gate", ["Customer consent","Claim accuracy","Proof boundary","Privacy and legal","Customer review rights","Channel scope","Revocation path","Reference receipt"]],
  ["SecondCustomerLaunchReadinessRoom", "First Pilot Expansion Rollout Reuse Market Pilot Second Customer Launch Readiness Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-second-customer-launch-readiness-room", "Pilot second customer launch readiness room", "v1118 second customer launch readiness room", ["Repeatability proof","Configuration delta","Data migration","Tenant isolation","Service capacity","Billing and procurement","Second launch owner","Readiness receipt"]],
  ["RepeatableCustomerLifecycleCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Repeatable Customer Lifecycle Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-repeatable-customer-lifecycle-council", "Pilot repeatable customer lifecycle council", "v1119 repeatable customer lifecycle council", ["Lifecycle evidence","Renewal playbook","Expansion playbook","Reference governance","Second-customer proof","Automation candidates","Control exceptions","Scale authorization receipt"]],
  ["ProductionCustomerPortfolioControlRoom", "First Pilot Expansion Rollout Reuse Market Pilot Production Customer Portfolio Control Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-customer-portfolio-control-room", "Pilot production customer portfolio control room", "v1120 production customer portfolio control room", ["Customer health","Accepted value","Service health","Renewal horizon","Expansion horizon","Portfolio risk","Owner capacity","Portfolio receipt"]],
  ["MultiTenantServiceCapacityGate", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Tenant Service Capacity Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-tenant-service-capacity-gate", "Pilot multi-tenant service capacity gate", "v1121 multi-tenant service capacity gate", ["Implementation capacity","Migration capacity","Reliability capacity","Support capacity","Security capacity","Customer success capacity","Staffing and economics","Capacity receipt"]],
  ["CustomerEvidenceNetworkGovernanceBoard", "First Pilot Expansion Rollout Reuse Market Pilot Customer Evidence Network Governance Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-evidence-network-governance-board", "Pilot customer evidence network governance board", "v1122 customer evidence network governance board", ["Customer consent","Anonymization","Tenant boundary","Claim portability","Bias and fairness","Regional rules","Revocation and deletion","Governance receipt"]],
  ["RegionalExpansionReadinessRoom", "First Pilot Expansion Rollout Reuse Market Pilot Regional Expansion Readiness Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-regional-expansion-readiness-room", "Pilot regional expansion readiness room", "v1123 regional expansion readiness room", ["Market demand","Legal and tax","Language and localization","Currency and billing","Data and privacy","Support coverage","Partner route","Regional readiness receipt"]],
  ["ClosedLoopProductLearningCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Closed-Loop Product Learning Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-closed-loop-product-learning-council", "Pilot closed-loop product learning council", "v1124 closed-loop product learning council", ["Observation quality","Outcome linkage","Tenant-safe aggregation","Hypothesis decision","Experiment guard","Product release handoff","Customer feedback return","Learning receipt"]],
  ["ProductionCustomerPortfolioAutopilot", "First Pilot Expansion Rollout Reuse Market Pilot Production Customer Portfolio Autopilot", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-production-customer-portfolio-autopilot", "Pilot production customer portfolio autopilot", "v1125 production customer portfolio autopilot", ["Portfolio signal intake","Customer priority score","Value-at-risk queue","Capacity-aware assignment","Human approval gate","Execution plan","Outcome feedback","Execution receipt"]],
  ["MultiRegionTenantControlPlane", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Region Tenant Control Plane", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-region-tenant-control-plane", "Pilot multi-region tenant control plane", "v1126 multi-region tenant control plane", ["Tenant identity","Regional routing","Data residency","Localized policy","Billing jurisdiction","Support routing","Recovery and continuity","Regional control receipt"]],
  ["OutcomeBasedCommercialModelBoard", "First Pilot Expansion Rollout Reuse Market Pilot Outcome-Based Commercial Model Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-outcome-based-commercial-model-board", "Pilot outcome-based commercial model board", "v1127 outcome-based commercial model board", ["Outcome definition","Baseline and attribution","Evidence confidence","Risk-sharing boundary","Caps and floors","Dispute route","Billing and reconciliation","Commercial terms receipt"]],
  ["AiGuidanceSafetyAndTrustCouncil", "First Pilot Expansion Rollout Reuse Market Pilot AI Guidance Safety and Trust Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-ai-guidance-safety-and-trust-council", "Pilot AI guidance safety and trust council", "v1128 ai guidance safety and trust council", ["Evidence grounding","Explanation and uncertainty","Tenant privacy","Fairness and harm","Human authority","Monitoring and drift","Rollback and incident","Trust receipt"]],
  ["PublicLaunchGoNoGoCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Public Launch Go/No-Go Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-public-launch-go-no-go-council", "Pilot public launch go no go council", "v1129 public launch go no go council", ["Product readiness","Security and privacy","Reliability and recovery","Billing and legal","Support and success","Trust and transparency","Launch authority","Go/no-go receipt"]],
  ["PublicLaunchOperationsCommand", "First Pilot Expansion Rollout Reuse Market Pilot Public Launch Operations Command", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-public-launch-operations-command", "Pilot public launch operations command", "v1130 public launch operations command", ["Live availability","Traffic and demand","Incident command","Customer communications","Support readiness","Billing operations","Rollback authority","Launch receipt"]],
  ["First100CustomersCapacityBoard", "First Pilot Expansion Rollout Reuse Market Pilot First 100 Customers Capacity Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-first-100-customers-capacity-board", "Pilot first 100 customers capacity board", "v1131 first 100 customers capacity board", ["Demand intake","Onboarding throughput","Infrastructure headroom","Security review capacity","Support coverage","Customer success capacity","Staffing and unit economics","Capacity receipt"]],
  ["GlobalComplianceAndTrustPassport", "First Pilot Expansion Rollout Reuse Market Pilot Global Compliance and Trust Passport", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-compliance-and-trust-passport", "Pilot global compliance and trust passport", "v1132 global compliance and trust passport", ["Identity and access","Data residency and privacy","Security assurance","AI governance","Accessibility and inclusion","Contract and regulatory mapping","Audit evidence","Trust passport receipt"]],
  ["AdaptiveCustomerValueNetwork", "First Pilot Expansion Rollout Reuse Market Pilot Adaptive Customer Value Network", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-adaptive-customer-value-network", "Pilot adaptive customer value network", "v1133 adaptive customer value network", ["Outcome signal","Tenant-safe learning","Recommendation relevance","Value opportunity","Human prioritization","Experiment and rollback","Benefit return","Value network receipt"]],
  ["BoardLevelGrowthAndRiskCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Board-Level Growth and Risk Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-board-level-growth-and-risk-council", "Pilot board level growth and risk council", "v1134 board level growth and risk council", ["Growth quality","Revenue durability","Customer concentration","Delivery capacity","Product and AI risk","Security, compliance, and trust","Capital and investment","Board decision receipt"]],
  ["PartnerEcosystemLaunchExchange", "First Pilot Expansion Rollout Reuse Market Pilot Partner Ecosystem Launch Exchange", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-partner-ecosystem-launch-exchange", "Pilot partner ecosystem launch exchange", "v1135 partner ecosystem launch exchange", ["Partner qualification","Customer boundary","Delivery accountability","Data and access","Commercial terms","Support and escalation","Quality and evidence","Ecosystem receipt"]],
  ["GlobalServiceReliabilityCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Global Service Reliability Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-service-reliability-council", "Pilot global service reliability council", "v1136 global service reliability council", ["Service objectives","Regional health","Dependency risk","Incident learning","Recovery readiness","Customer impact","Reliability investment","Reliability receipt"]],
  ["EnterpriseProcurementAccelerationRoom", "First Pilot Expansion Rollout Reuse Market Pilot Enterprise Procurement Acceleration Room", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-enterprise-procurement-acceleration-room", "Pilot enterprise procurement acceleration room", "v1137 enterprise procurement acceleration room", ["Buyer requirements","Security due diligence","Privacy and data","Legal and commercial","Architecture and integration","Implementation and service","Approval path","Procurement receipt"]],
  ["MultiMarketUnitEconomicsCommand", "First Pilot Expansion Rollout Reuse Market Pilot Multi-Market Unit Economics Command", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-multi-market-unit-economics-command", "Pilot multi market unit economics command", "v1138 multi market unit economics command", ["Pricing and packaging","Acquisition economics","Implementation economics","Platform economics","Service economics","Retention and expansion","Cash and downside","Economics receipt"]],
  ["GlobalOperatingModelApprovalCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Global Operating Model Approval Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-operating-model-approval-council", "Pilot global operating model approval council", "v1139 global operating model approval council", ["Operating scope","Decision rights","Product and platform ownership","Regional and tenant model","Partner delivery model","Service and support model","Economics and investment","Operating approval receipt"]],
  ["GlobalOperatingRhythmCommand", "First Pilot Expansion Rollout Reuse Market Pilot Global Operating Rhythm Command", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-operating-rhythm-command", "Pilot global operating rhythm command", "v1140 global operating rhythm command", ["Daily control","Weekly operating review","Monthly portfolio review","Quarterly strategy and risk","Customer and partner rhythm","Incident and recovery rhythm","Board and audit rhythm","Cadence receipt"]],
  ["CustomerAndPartnerRiskNetwork", "First Pilot Expansion Rollout Reuse Market Pilot Customer and Partner Risk Network", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-customer-and-partner-risk-network", "Pilot customer and partner risk network", "v1141 customer and partner risk network", ["Customer portfolio risk","Partner dependency risk","Concentration and contagion","Service and delivery risk","Trust and compliance risk","Incident and recovery","Risk response authority","Network risk receipt"]],
  ["EnterpriseValueRealizationLedger", "First Pilot Expansion Rollout Reuse Market Pilot Enterprise Value Realization Ledger", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-enterprise-value-realization-ledger", "Pilot enterprise value realization ledger", "v1142 enterprise value realization ledger", ["Value promise baseline","Workflow adoption","Outcome acceptance","Evidence and attribution","Economic realization","Renewal and expansion","Correction and learning","Realization receipt"]],
  ["RegulatedMarketEntryCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Regulated Market Entry Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-regulated-market-entry-council", "Pilot regulated market entry council", "v1143 regulated market entry council", ["Market and sector scope","Entity and licensing","Data and privacy","Security and assurance","AI and model obligations","Commercial and tax","Operating readiness","Entry approval receipt"]],
  ["CeoOperatingPortfolioReview", "First Pilot Expansion Rollout Reuse Market Pilot CEO Operating Portfolio Review", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-ceo-operating-portfolio-review", "Pilot CEO operating portfolio review", "v1144 ceo operating portfolio review", ["Portfolio value","Customer and market health","Risk and resilience","Product and AI","Service and capacity","People, partners, and organization","Capital and scenarios","CEO decision receipt"]],
  ["EnterpriseOperatingScenarioSimulator", "First Pilot Expansion Rollout Reuse Market Pilot Enterprise Operating Scenario Simulator", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-enterprise-operating-scenario-simulator", "Pilot enterprise operating scenario simulator", "v1145 enterprise operating scenario simulator", ["Baseline and assumptions","Growth scenario","Capacity scenario","Customer and market scenario","Product and AI scenario","Risk and resilience scenario","Capital and stop rules","Scenario decision receipt"]],
  ["GlobalCapitalAndCapacityAllocationBoard", "First Pilot Expansion Rollout Reuse Market Pilot Global Capital and Capacity Allocation Board", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-global-capital-and-capacity-allocation-board", "Pilot global capital and capacity allocation board", "v1146 global capital and capacity allocation board", ["Customer value priority","Market allocation","Product and platform allocation","Reliability and trust allocation","Service and delivery allocation","People and partner allocation","Cash and option reserve","Allocation receipt"]],
  ["AnnualStrategyRenewalCouncil", "First Pilot Expansion Rollout Reuse Market Pilot Annual Strategy Renewal Council", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-annual-strategy-renewal-council", "Pilot annual strategy renewal council", "v1147 annual strategy renewal council", ["Strategy thesis","Realized value","Customer and market evidence","Product and AI evidence","Risk and resilience","Organization and capacity","Capital and alternatives","Strategy renewal receipt"]],
  ["ExecutiveCommitmentReleaseGate", "First Pilot Expansion Rollout Reuse Market Pilot Executive Commitment Release Gate", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-executive-commitment-release-gate", "Pilot executive commitment release gate", "v1148 executive commitment release gate", ["Commitment definition","Evidence threshold","Customer and market boundary","Capacity and dependency","Risk and downside","Authority and dissent","Communication and rollback","Commitment release receipt"]],
  ["OperatingOutcomeAccountabilityLedger", "First Pilot Expansion Rollout Reuse Market Pilot Operating Outcome Accountability Ledger", "copy-command-first-pilot-expansion-rollout-reuse-market-pilot-operating-outcome-accountability-ledger", "Pilot operating outcome accountability ledger", "v1149 operating outcome accountability ledger", ["Released commitment","Accountable owner","Milestone and leading signal","Outcome and customer effect","Economic and risk effect","Variance and intervention","Learning and consequence","Accountability receipt"]],
].forEach(([suffix, label, copyAction, signal, track, axes = []]) => {
  assert(app.includes(label), `${label} release label is missing.`);
  assert(app.includes(`function buildCommandFirstPilotExpansionRolloutReuseMarketPilot${suffix}Summary`), `${label} summary model is missing.`);
  assert(app.includes(`function buildCommandFirstPilotExpansionRolloutReuseMarketPilot${suffix}`), `${label} model is missing.`);
  assert(app.includes(`function renderCommandFirstPilotExpansionRolloutReuseMarketPilot${suffix}Preview`), `${label} render path is missing.`);
  assert(app.includes(copyAction), `${label} copy action is missing.`);
  assert(app.includes(signal), `${label} primary signal is missing.`);
  assert(app.includes(track), `${label} Build Phase track is missing.`);
  axes.forEach((axis) => assert(app.includes(axis), `${label} is missing the ${axis} axis.`));
});
assert(app.includes("getActivePilotRunwayReleases"), "app.js is missing active pilot runway release gating.");
assert(app.includes("renderCommandPilotRunwayStageStrip"), "app.js is missing the pilot runway release strip.");
assert(app.includes("pilotRunwayCopyRelease"), "app.js is missing the generic pilot runway copy handler.");
assert(app.includes("const copyText = encoded"), "app.js should keep the pilot runway copy fallback lazy.");
assert(css.includes("command-pilot-runway-stage-strip"), "styles.css is missing the pilot runway strip shell.");
assert(app.includes("First Pilot Expansion Rollout Reuse Market Pilot Scope Lock"), "First Pilot Expansion Rollout Reuse Market Pilot Scope Lock release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketPilotScopeLockSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Scope Lock summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketPilotScopeLock"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Scope Lock model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseMarketPilotScopeLockPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Scope Lock render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseMarketPilotScopeLockPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Market Pilot Scope Lock hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-market-pilot-scope-lock"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Scope Lock copy action.");
assert(app.includes("Pilot scope lock"), "First Pilot Expansion Rollout Reuse Market Pilot Scope Lock should include the pilot scope lock signal.");
assert(app.includes("Record boundary"), "First Pilot Expansion Rollout Reuse Market Pilot Scope Lock should include record boundary.");
assert(app.includes("Proof boundary"), "First Pilot Expansion Rollout Reuse Market Pilot Scope Lock should include proof boundary.");
assert(app.includes("Sponsor boundary"), "First Pilot Expansion Rollout Reuse Market Pilot Scope Lock should include sponsor boundary.");
assert(app.includes("Support boundary"), "First Pilot Expansion Rollout Reuse Market Pilot Scope Lock should include support boundary.");
assert(app.includes("Rollback route"), "First Pilot Expansion Rollout Reuse Market Pilot Scope Lock should include rollback route.");
assert(app.includes("Tenant boundary"), "First Pilot Expansion Rollout Reuse Market Pilot Scope Lock should include tenant boundary.");
assert(app.includes("Review gate"), "First Pilot Expansion Rollout Reuse Market Pilot Scope Lock should include review gate.");
assert(app.includes("Scope closure"), "First Pilot Expansion Rollout Reuse Market Pilot Scope Lock should include scope closure.");
assert(app.includes("Lock pilot scope"), "First Pilot Expansion Rollout Reuse Market Pilot Scope Lock should include the lock pilot scope option.");
assert(app.includes("v803 first pilot expansion rollout reuse market pilot scope lock"), "Build Phase is missing the v803 first pilot expansion rollout reuse market pilot scope lock track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt"), "First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketPilotReadinessReceiptSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketPilotReadinessReceipt"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseMarketPilotReadinessReceiptPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseMarketPilotReadinessReceiptPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-market-pilot-readiness-receipt"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt copy action.");
assert(app.includes("Readiness receipt"), "First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt should include the readiness receipt signal.");
assert(app.includes("Receipt readiness"), "First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt should include receipt readiness.");
assert(app.includes("Support promise"), "First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt should include support promise.");
assert(app.includes("Sponsor acceptance"), "First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt should include sponsor acceptance.");
assert(app.includes("Rollback proof"), "First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt should include rollback proof.");
assert(app.includes("Launch boundary"), "First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt should include launch boundary.");
assert(app.includes("Pilot evidence"), "First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt should include pilot evidence.");
assert(app.includes("First review lock"), "First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt should include first review lock.");
assert(app.includes("Receipt closure"), "First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt should include receipt closure.");
assert(app.includes("Issue readiness receipt"), "First Pilot Expansion Rollout Reuse Market Pilot Readiness Receipt should include the issue readiness receipt option.");
assert(app.includes("v802 first pilot expansion rollout reuse market pilot readiness receipt"), "Build Phase is missing the v802 first pilot expansion rollout reuse market pilot readiness receipt track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Market Pilot Envelope"), "First Pilot Expansion Rollout Reuse Market Pilot Envelope release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketPilotEnvelopeSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Envelope summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketPilotEnvelope"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Envelope model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseMarketPilotEnvelopePreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Envelope render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseMarketPilotEnvelopePreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Market Pilot Envelope hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-market-pilot-envelope"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Pilot Envelope copy action.");
assert(app.includes("Pilot envelope"), "First Pilot Expansion Rollout Reuse Market Pilot Envelope should include the pilot envelope signal.");
assert(app.includes("Allowed records"), "First Pilot Expansion Rollout Reuse Market Pilot Envelope should include allowed records.");
assert(app.includes("Proof limit"), "First Pilot Expansion Rollout Reuse Market Pilot Envelope should include proof limit.");
assert(app.includes("Support promise"), "First Pilot Expansion Rollout Reuse Market Pilot Envelope should include support promise.");
assert(app.includes("Rollback path"), "First Pilot Expansion Rollout Reuse Market Pilot Envelope should include rollback path.");
assert(app.includes("Review window"), "First Pilot Expansion Rollout Reuse Market Pilot Envelope should include review window.");
assert(app.includes("Boundary lock"), "First Pilot Expansion Rollout Reuse Market Pilot Envelope should include boundary lock.");
assert(app.includes("Sponsor acceptance"), "First Pilot Expansion Rollout Reuse Market Pilot Envelope should include sponsor acceptance.");
assert(app.includes("Envelope closure"), "First Pilot Expansion Rollout Reuse Market Pilot Envelope should include envelope closure.");
assert(app.includes("Open pilot envelope"), "First Pilot Expansion Rollout Reuse Market Pilot Envelope should include the open pilot envelope option.");
assert(app.includes("v801 first pilot expansion rollout reuse market pilot envelope"), "Build Phase is missing the v801 first pilot expansion rollout reuse market pilot envelope track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Market Launch Passport"), "First Pilot Expansion Rollout Reuse Market Launch Passport release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketLaunchPassportSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Launch Passport summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketLaunchPassport"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Launch Passport model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseMarketLaunchPassportPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Launch Passport render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseMarketLaunchPassportPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Market Launch Passport hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-market-launch-passport"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Launch Passport copy action.");
assert(app.includes("Market launch passport"), "First Pilot Expansion Rollout Reuse Market Launch Passport should include the market launch passport signal.");
assert(app.includes("Passport proof seal"), "First Pilot Expansion Rollout Reuse Market Launch Passport should include passport proof seal.");
assert(app.includes("Sponsor approval seal"), "First Pilot Expansion Rollout Reuse Market Launch Passport should include sponsor approval seal.");
assert(app.includes("Support calm seal"), "First Pilot Expansion Rollout Reuse Market Launch Passport should include support calm seal.");
assert(app.includes("Rollback route seal"), "First Pilot Expansion Rollout Reuse Market Launch Passport should include rollback route seal.");
assert(app.includes("Boundary limit seal"), "First Pilot Expansion Rollout Reuse Market Launch Passport should include boundary limit seal.");
assert(app.includes("Pilot envelope readiness"), "First Pilot Expansion Rollout Reuse Market Launch Passport should include pilot envelope readiness.");
assert(app.includes("Review cadence seal"), "First Pilot Expansion Rollout Reuse Market Launch Passport should include review cadence seal.");
assert(app.includes("Passport closure"), "First Pilot Expansion Rollout Reuse Market Launch Passport should include passport closure.");
assert(app.includes("Issue pilot envelope"), "First Pilot Expansion Rollout Reuse Market Launch Passport should include the issue pilot envelope option.");
assert(app.includes("v800 first pilot expansion rollout reuse market launch passport"), "Build Phase is missing the v800 first pilot expansion rollout reuse market launch passport track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Market Decision Room"), "First Pilot Expansion Rollout Reuse Market Decision Room release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketDecisionRoomSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Decision Room summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketDecisionRoom"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Decision Room model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseMarketDecisionRoomPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Decision Room render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseMarketDecisionRoomPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Market Decision Room hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-market-decision-room"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Decision Room copy action.");
assert(app.includes("Market decision room"), "First Pilot Expansion Rollout Reuse Market Decision Room should include the market decision room signal.");
assert(app.includes("Open-next-market decision"), "First Pilot Expansion Rollout Reuse Market Decision Room should include open-next-market decision.");
assert(app.includes("Guarded expansion decision"), "First Pilot Expansion Rollout Reuse Market Decision Room should include guarded expansion decision.");
assert(app.includes("Proof repair decision"), "First Pilot Expansion Rollout Reuse Market Decision Room should include proof repair decision.");
assert(app.includes("Sponsor permission decision"), "First Pilot Expansion Rollout Reuse Market Decision Room should include sponsor permission decision.");
assert(app.includes("Support calm decision"), "First Pilot Expansion Rollout Reuse Market Decision Room should include support calm decision.");
assert(app.includes("Rollback-safe decision"), "First Pilot Expansion Rollout Reuse Market Decision Room should include rollback-safe decision.");
assert(app.includes("Tenant-local hold decision"), "First Pilot Expansion Rollout Reuse Market Decision Room should include tenant-local hold decision.");
assert(app.includes("Launch passport readiness"), "First Pilot Expansion Rollout Reuse Market Decision Room should include launch passport readiness.");
assert(app.includes("Open launch passport"), "First Pilot Expansion Rollout Reuse Market Decision Room should include the open launch passport option.");
assert(app.includes("v799 first pilot expansion rollout reuse market decision room"), "Build Phase is missing the v799 first pilot expansion rollout reuse market decision room track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Market Expansion Gate"), "First Pilot Expansion Rollout Reuse Market Expansion Gate release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketExpansionGateSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Expansion Gate summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketExpansionGate"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Expansion Gate model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseMarketExpansionGatePreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Expansion Gate render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseMarketExpansionGatePreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Market Expansion Gate hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-market-expansion-gate"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Expansion Gate copy action.");
assert(app.includes("Market expansion gate"), "First Pilot Expansion Rollout Reuse Market Expansion Gate should include the market expansion gate signal.");
assert(app.includes("Local proof gate"), "First Pilot Expansion Rollout Reuse Market Expansion Gate should include local proof gate.");
assert(app.includes("Sponsor permission gate"), "First Pilot Expansion Rollout Reuse Market Expansion Gate should include sponsor permission gate.");
assert(app.includes("Support readiness gate"), "First Pilot Expansion Rollout Reuse Market Expansion Gate should include support readiness gate.");
assert(app.includes("Rollback route gate"), "First Pilot Expansion Rollout Reuse Market Expansion Gate should include rollback route gate.");
assert(app.includes("Boundary safety gate"), "First Pilot Expansion Rollout Reuse Market Expansion Gate should include boundary safety gate.");
assert(app.includes("Expansion scope gate"), "First Pilot Expansion Rollout Reuse Market Expansion Gate should include expansion scope gate.");
assert(app.includes("Decision room readiness"), "First Pilot Expansion Rollout Reuse Market Expansion Gate should include decision room readiness.");
assert(app.includes("Gate closure"), "First Pilot Expansion Rollout Reuse Market Expansion Gate should include gate closure.");
assert(app.includes("Open market decision room"), "First Pilot Expansion Rollout Reuse Market Expansion Gate should include the open market decision room option.");
assert(app.includes("v798 first pilot expansion rollout reuse market expansion gate"), "Build Phase is missing the v798 first pilot expansion rollout reuse market expansion gate track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Market Learning Receipt"), "First Pilot Expansion Rollout Reuse Market Learning Receipt release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketLearningReceiptSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Learning Receipt summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketLearningReceipt"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Learning Receipt model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseMarketLearningReceiptPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Learning Receipt render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseMarketLearningReceiptPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Market Learning Receipt hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-market-learning-receipt"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Learning Receipt copy action.");
assert(app.includes("Market learning receipt"), "First Pilot Expansion Rollout Reuse Market Learning Receipt should include the market learning receipt signal.");
assert(app.includes("Outcome proof receipt"), "First Pilot Expansion Rollout Reuse Market Learning Receipt should include outcome proof receipt.");
assert(app.includes("Boundary learning receipt"), "First Pilot Expansion Rollout Reuse Market Learning Receipt should include boundary learning receipt.");
assert(app.includes("Sponsor learning acceptance"), "First Pilot Expansion Rollout Reuse Market Learning Receipt should include sponsor learning acceptance.");
assert(app.includes("Support learning calm"), "First Pilot Expansion Rollout Reuse Market Learning Receipt should include support learning calm.");
assert(app.includes("Rollback memory receipt"), "First Pilot Expansion Rollout Reuse Market Learning Receipt should include rollback memory receipt.");
assert(app.includes("Reusable learning route"), "First Pilot Expansion Rollout Reuse Market Learning Receipt should include reusable learning route.");
assert(app.includes("Expansion gate readiness"), "First Pilot Expansion Rollout Reuse Market Learning Receipt should include expansion gate readiness.");
assert(app.includes("Receipt closure"), "First Pilot Expansion Rollout Reuse Market Learning Receipt should include receipt closure.");
assert(app.includes("Open market expansion gate"), "First Pilot Expansion Rollout Reuse Market Learning Receipt should include the open market expansion gate option.");
assert(app.includes("v797 first pilot expansion rollout reuse market learning receipt"), "Build Phase is missing the v797 first pilot expansion rollout reuse market learning receipt track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch"), "First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketTransferOutcomeWatchSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketTransferOutcomeWatch"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseMarketTransferOutcomeWatchPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseMarketTransferOutcomeWatchPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-market-transfer-outcome-watch"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch copy action.");
assert(app.includes("Market transfer outcome watch"), "First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch should include the market transfer outcome watch signal.");
assert(app.includes("Next-market proof"), "First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch should include next-market proof.");
assert(app.includes("Boundary drift watch"), "First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch should include boundary drift watch.");
assert(app.includes("Sponsor response watch"), "First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch should include sponsor response watch.");
assert(app.includes("Support calm watch"), "First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch should include support calm watch.");
assert(app.includes("Rollback travel watch"), "First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch should include rollback travel watch.");
assert(app.includes("Reusable learning fit"), "First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch should include reusable learning fit.");
assert(app.includes("Outcome cadence"), "First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch should include outcome cadence.");
assert(app.includes("Learning receipt readiness"), "First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch should include learning receipt readiness.");
assert(app.includes("Open market learning receipt"), "First Pilot Expansion Rollout Reuse Market Transfer Outcome Watch should include the open market learning receipt option.");
assert(app.includes("v796 first pilot expansion rollout reuse market transfer outcome watch"), "Build Phase is missing the v796 first pilot expansion rollout reuse market transfer outcome watch track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Market Transfer Packet"), "First Pilot Expansion Rollout Reuse Market Transfer Packet release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketTransferPacketSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Transfer Packet summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseMarketTransferPacket"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Transfer Packet model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseMarketTransferPacketPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Transfer Packet render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseMarketTransferPacketPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Market Transfer Packet hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-market-transfer-packet"), "app.js is missing the First Pilot Expansion Rollout Reuse Market Transfer Packet copy action.");
assert(app.includes("Reuse market transfer packet"), "First Pilot Expansion Rollout Reuse Market Transfer Packet should include the reuse market transfer packet signal.");
assert(app.includes("Market scope fit"), "First Pilot Expansion Rollout Reuse Market Transfer Packet should include market scope fit.");
assert(app.includes("Proof portability"), "First Pilot Expansion Rollout Reuse Market Transfer Packet should include proof portability.");
assert(app.includes("Tenant boundary transfer"), "First Pilot Expansion Rollout Reuse Market Transfer Packet should include tenant boundary transfer.");
assert(app.includes("Sponsor transfer readiness"), "First Pilot Expansion Rollout Reuse Market Transfer Packet should include sponsor transfer readiness.");
assert(app.includes("Support market route"), "First Pilot Expansion Rollout Reuse Market Transfer Packet should include support market route.");
assert(app.includes("Rollback transfer route"), "First Pilot Expansion Rollout Reuse Market Transfer Packet should include rollback transfer route.");
assert(app.includes("Learning passport fit"), "First Pilot Expansion Rollout Reuse Market Transfer Packet should include learning passport fit.");
assert(app.includes("Packet acceptance"), "First Pilot Expansion Rollout Reuse Market Transfer Packet should include packet acceptance.");
assert(app.includes("Open market transfer outcome watch"), "First Pilot Expansion Rollout Reuse Market Transfer Packet should include the open market transfer outcome watch option.");
assert(app.includes("v795 first pilot expansion rollout reuse market transfer packet"), "Build Phase is missing the v795 first pilot expansion rollout reuse market transfer packet track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Closeout Receipt"), "First Pilot Expansion Rollout Reuse Closeout Receipt release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseCloseoutReceiptSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Closeout Receipt summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseCloseoutReceipt"), "app.js is missing the First Pilot Expansion Rollout Reuse Closeout Receipt model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseCloseoutReceiptPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Closeout Receipt render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseCloseoutReceiptPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Closeout Receipt hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-closeout-receipt"), "app.js is missing the First Pilot Expansion Rollout Reuse Closeout Receipt copy action.");
assert(app.includes("Reuse closeout receipt"), "First Pilot Expansion Rollout Reuse Closeout Receipt should include the reuse closeout receipt signal.");
assert(app.includes("Outcome proof seal"), "First Pilot Expansion Rollout Reuse Closeout Receipt should include outcome proof seal.");
assert(app.includes("Support closeout"), "First Pilot Expansion Rollout Reuse Closeout Receipt should include support closeout.");
assert(app.includes("Rollback memory"), "First Pilot Expansion Rollout Reuse Closeout Receipt should include rollback memory.");
assert(app.includes("Sponsor closure"), "First Pilot Expansion Rollout Reuse Closeout Receipt should include sponsor closure.");
assert(app.includes("Tenant boundary receipt"), "First Pilot Expansion Rollout Reuse Closeout Receipt should include tenant boundary receipt.");
assert(app.includes("Next-market learning"), "First Pilot Expansion Rollout Reuse Closeout Receipt should include next-market learning.");
assert(app.includes("Receipt acceptance"), "First Pilot Expansion Rollout Reuse Closeout Receipt should include receipt acceptance.");
assert(app.includes("Market transfer readiness"), "First Pilot Expansion Rollout Reuse Closeout Receipt should include market transfer readiness.");
assert(app.includes("Open market transfer packet"), "First Pilot Expansion Rollout Reuse Closeout Receipt should include the open market transfer packet option.");
assert(app.includes("v794 first pilot expansion rollout reuse closeout receipt"), "Build Phase is missing the v794 first pilot expansion rollout reuse closeout receipt track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Launch Outcome Watch"), "First Pilot Expansion Rollout Reuse Launch Outcome Watch release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseLaunchOutcomeWatchSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Launch Outcome Watch summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseLaunchOutcomeWatch"), "app.js is missing the First Pilot Expansion Rollout Reuse Launch Outcome Watch model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseLaunchOutcomeWatchPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Launch Outcome Watch render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseLaunchOutcomeWatchPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Launch Outcome Watch hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-launch-outcome-watch"), "app.js is missing the First Pilot Expansion Rollout Reuse Launch Outcome Watch copy action.");
assert(app.includes("Reuse launch outcome watch"), "First Pilot Expansion Rollout Reuse Launch Outcome Watch should include the reuse launch outcome watch signal.");
assert(app.includes("Outcome proof"), "First Pilot Expansion Rollout Reuse Launch Outcome Watch should include outcome proof.");
assert(app.includes("Support calm"), "First Pilot Expansion Rollout Reuse Launch Outcome Watch should include support calm.");
assert(app.includes("Rollback readiness"), "First Pilot Expansion Rollout Reuse Launch Outcome Watch should include rollback readiness.");
assert(app.includes("Sponsor response"), "First Pilot Expansion Rollout Reuse Launch Outcome Watch should include sponsor response.");
assert(app.includes("Tenant boundary watch"), "First Pilot Expansion Rollout Reuse Launch Outcome Watch should include tenant boundary watch.");
assert(app.includes("Learning reuse route"), "First Pilot Expansion Rollout Reuse Launch Outcome Watch should include learning reuse route.");
assert(app.includes("Watch cadence"), "First Pilot Expansion Rollout Reuse Launch Outcome Watch should include watch cadence.");
assert(app.includes("Closeout readiness"), "First Pilot Expansion Rollout Reuse Launch Outcome Watch should include closeout readiness.");
assert(app.includes("Open closeout receipt"), "First Pilot Expansion Rollout Reuse Launch Outcome Watch should include the open closeout receipt option.");
assert(app.includes("v793 first pilot expansion rollout reuse launch outcome watch"), "Build Phase is missing the v793 first pilot expansion rollout reuse launch outcome watch track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Launch Handoff"), "First Pilot Expansion Rollout Reuse Launch Handoff release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseLaunchHandoffSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Launch Handoff summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseLaunchHandoff"), "app.js is missing the First Pilot Expansion Rollout Reuse Launch Handoff model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseLaunchHandoffPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Launch Handoff render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseLaunchHandoffPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Launch Handoff hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-launch-handoff"), "app.js is missing the First Pilot Expansion Rollout Reuse Launch Handoff copy action.");
assert(app.includes("Reuse launch handoff"), "First Pilot Expansion Rollout Reuse Launch Handoff should include the reuse launch handoff signal.");
assert(app.includes("Handoff readiness"), "First Pilot Expansion Rollout Reuse Launch Handoff should include handoff readiness.");
assert(app.includes("Owner receipt"), "First Pilot Expansion Rollout Reuse Launch Handoff should include owner receipt.");
assert(app.includes("Rollback handoff"), "First Pilot Expansion Rollout Reuse Launch Handoff should include rollback handoff.");
assert(app.includes("Launch limit lock"), "First Pilot Expansion Rollout Reuse Launch Handoff should include launch limit lock.");
assert(app.includes("Sponsor transfer"), "First Pilot Expansion Rollout Reuse Launch Handoff should include sponsor transfer.");
assert(app.includes("Tenant boundary lock"), "First Pilot Expansion Rollout Reuse Launch Handoff should include tenant boundary lock.");
assert(app.includes("Next reuse route"), "First Pilot Expansion Rollout Reuse Launch Handoff should include next reuse route.");
assert(app.includes("Handoff closure"), "First Pilot Expansion Rollout Reuse Launch Handoff should include handoff closure.");
assert(app.includes("Open launch handoff"), "First Pilot Expansion Rollout Reuse Launch Handoff should include the open launch handoff option.");
assert(app.includes("v792 first pilot expansion rollout reuse launch handoff"), "Build Phase is missing the v792 first pilot expansion rollout reuse launch handoff track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Release Candidate"), "First Pilot Expansion Rollout Reuse Release Candidate release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseReleaseCandidateSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Release Candidate summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseReleaseCandidate"), "app.js is missing the First Pilot Expansion Rollout Reuse Release Candidate model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseReleaseCandidatePreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Release Candidate render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseReleaseCandidatePreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Release Candidate hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-release-candidate"), "app.js is missing the First Pilot Expansion Rollout Reuse Release Candidate copy action.");
assert(app.includes("Reuse release candidate"), "First Pilot Expansion Rollout Reuse Release Candidate should include the reuse release candidate signal.");
assert(app.includes("Candidate readiness"), "First Pilot Expansion Rollout Reuse Release Candidate should include candidate readiness.");
assert(app.includes("Launch limit"), "First Pilot Expansion Rollout Reuse Release Candidate should include launch limit.");
assert(app.includes("Rollback proof"), "First Pilot Expansion Rollout Reuse Release Candidate should include rollback proof.");
assert(app.includes("Sponsor handoff"), "First Pilot Expansion Rollout Reuse Release Candidate should include sponsor handoff.");
assert(app.includes("Tenant-safe release"), "First Pilot Expansion Rollout Reuse Release Candidate should include tenant-safe release.");
assert(app.includes("Proof freeze"), "First Pilot Expansion Rollout Reuse Release Candidate should include proof freeze.");
assert(app.includes("Launch route"), "First Pilot Expansion Rollout Reuse Release Candidate should include launch route.");
assert(app.includes("Candidate closure"), "First Pilot Expansion Rollout Reuse Release Candidate should include candidate closure.");
assert(app.includes("Name release candidate"), "First Pilot Expansion Rollout Reuse Release Candidate should include the name release candidate option.");
assert(app.includes("v791 first pilot expansion rollout reuse release candidate"), "Build Phase is missing the v791 first pilot expansion rollout reuse release candidate track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Council Packet"), "First Pilot Expansion Rollout Reuse Council Packet release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseCouncilPacketSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Council Packet summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseCouncilPacket"), "app.js is missing the First Pilot Expansion Rollout Reuse Council Packet model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseCouncilPacketPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Council Packet render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseCouncilPacketPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Council Packet hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-council-packet"), "app.js is missing the First Pilot Expansion Rollout Reuse Council Packet copy action.");
assert(app.includes("Reuse council packet"), "First Pilot Expansion Rollout Reuse Council Packet should include the reuse council packet signal.");
assert(app.includes("Council readiness"), "First Pilot Expansion Rollout Reuse Council Packet should include council readiness.");
assert(app.includes("Proof bundle"), "First Pilot Expansion Rollout Reuse Council Packet should include proof bundle.");
assert(app.includes("Exception clearance"), "First Pilot Expansion Rollout Reuse Council Packet should include exception clearance.");
assert(app.includes("Rollback boundary"), "First Pilot Expansion Rollout Reuse Council Packet should include rollback boundary.");
assert(app.includes("Tenant boundary"), "First Pilot Expansion Rollout Reuse Council Packet should include tenant boundary.");
assert(app.includes("Sponsor-safe story"), "First Pilot Expansion Rollout Reuse Council Packet should include sponsor-safe story.");
assert(app.includes("Release candidate route"), "First Pilot Expansion Rollout Reuse Council Packet should include release candidate route.");
assert(app.includes("Packet closure"), "First Pilot Expansion Rollout Reuse Council Packet should include packet closure.");
assert(app.includes("Open release candidate"), "First Pilot Expansion Rollout Reuse Council Packet should include the release candidate option.");
assert(app.includes("v790 first pilot expansion rollout reuse council packet"), "Build Phase is missing the v790 first pilot expansion rollout reuse council packet track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Learning Ledger"), "First Pilot Expansion Rollout Reuse Learning Ledger release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseLearningLedgerSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Learning Ledger summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseLearningLedger"), "app.js is missing the First Pilot Expansion Rollout Reuse Learning Ledger model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseLearningLedgerPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Learning Ledger render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseLearningLedgerPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Learning Ledger hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-learning-ledger"), "app.js is missing the First Pilot Expansion Rollout Reuse Learning Ledger copy action.");
assert(app.includes("Reuse learning ledger"), "First Pilot Expansion Rollout Reuse Learning Ledger should include the reuse learning ledger signal.");
assert(app.includes("Reusable learning"), "First Pilot Expansion Rollout Reuse Learning Ledger should include reusable learning.");
assert(app.includes("Evidence weight"), "First Pilot Expansion Rollout Reuse Learning Ledger should include evidence weight.");
assert(app.includes("Exception memory"), "First Pilot Expansion Rollout Reuse Learning Ledger should include exception memory.");
assert(app.includes("Rollback memory"), "First Pilot Expansion Rollout Reuse Learning Ledger should include rollback memory.");
assert(app.includes("Tenant learning boundary"), "First Pilot Expansion Rollout Reuse Learning Ledger should include tenant learning boundary.");
assert(app.includes("Sponsor learning safety"), "First Pilot Expansion Rollout Reuse Learning Ledger should include sponsor learning safety.");
assert(app.includes("Next learning use"), "First Pilot Expansion Rollout Reuse Learning Ledger should include next learning use.");
assert(app.includes("Ledger closure"), "First Pilot Expansion Rollout Reuse Learning Ledger should include ledger closure.");
assert(app.includes("Store reusable learning"), "First Pilot Expansion Rollout Reuse Learning Ledger should include the reusable learning option.");
assert(app.includes("v789 first pilot expansion rollout reuse learning ledger"), "Build Phase is missing the v789 first pilot expansion rollout reuse learning ledger track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Exception Review"), "First Pilot Expansion Rollout Reuse Exception Review release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseExceptionReviewSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Exception Review summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseExceptionReview"), "app.js is missing the First Pilot Expansion Rollout Reuse Exception Review model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseExceptionReviewPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Exception Review render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseExceptionReviewPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Exception Review hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-exception-review"), "app.js is missing the First Pilot Expansion Rollout Reuse Exception Review copy action.");
assert(app.includes("Reuse exception review"), "First Pilot Expansion Rollout Reuse Exception Review should include the reuse exception review signal.");
assert(app.includes("Exception control"), "First Pilot Expansion Rollout Reuse Exception Review should include exception control.");
assert(app.includes("Proof holes"), "First Pilot Expansion Rollout Reuse Exception Review should include proof holes.");
assert(app.includes("Support rollback"), "First Pilot Expansion Rollout Reuse Exception Review should include support rollback.");
assert(app.includes("Sponsor-safe retune"), "First Pilot Expansion Rollout Reuse Exception Review should include sponsor-safe retune.");
assert(app.includes("Tenant boundary"), "First Pilot Expansion Rollout Reuse Exception Review should include tenant boundary.");
assert(app.includes("Decision route"), "First Pilot Expansion Rollout Reuse Exception Review should include decision route.");
assert(app.includes("Exception closure"), "First Pilot Expansion Rollout Reuse Exception Review should include exception closure.");
assert(app.includes("Retune before reuse"), "First Pilot Expansion Rollout Reuse Exception Review should include the retune decision option.");
assert(app.includes("v788 first pilot expansion rollout reuse exception review"), "Build Phase is missing the v788 first pilot expansion rollout reuse exception review track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Confidence Ledger"), "First Pilot Expansion Rollout Reuse Confidence Ledger release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseConfidenceLedgerSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Confidence Ledger summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseConfidenceLedger"), "app.js is missing the First Pilot Expansion Rollout Reuse Confidence Ledger model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseConfidenceLedgerPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Confidence Ledger render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseConfidenceLedgerPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Confidence Ledger hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-confidence-ledger"), "app.js is missing the First Pilot Expansion Rollout Reuse Confidence Ledger copy action.");
assert(app.includes("Reuse confidence ledger"), "First Pilot Expansion Rollout Reuse Confidence Ledger should include the reuse confidence ledger signal.");
assert(app.includes("Ledger confidence"), "First Pilot Expansion Rollout Reuse Confidence Ledger should include the ledger confidence signal.");
assert(app.includes("Proof age"), "First Pilot Expansion Rollout Reuse Confidence Ledger should include the proof age signal.");
assert(app.includes("Exception notes"), "First Pilot Expansion Rollout Reuse Confidence Ledger should include exception notes.");
assert(app.includes("Sponsor-safe entry"), "First Pilot Expansion Rollout Reuse Confidence Ledger should include sponsor-safe entry.");
assert(app.includes("Rollback boundary"), "First Pilot Expansion Rollout Reuse Confidence Ledger should include rollback boundary.");
assert(app.includes("Reuse boundary"), "First Pilot Expansion Rollout Reuse Confidence Ledger should include reuse boundary.");
assert(app.includes("Next reuse decision"), "First Pilot Expansion Rollout Reuse Confidence Ledger should include next reuse decision.");
assert(app.includes("Store reusable confidence"), "First Pilot Expansion Rollout Reuse Confidence Ledger should include the reusable confidence option.");
assert(app.includes("v787 first pilot expansion rollout reuse confidence ledger"), "Build Phase is missing the v787 first pilot expansion rollout reuse confidence ledger track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Graduation Gate"), "First Pilot Expansion Rollout Reuse Graduation Gate release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseGraduationGateSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Graduation Gate summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseGraduationGate"), "app.js is missing the First Pilot Expansion Rollout Reuse Graduation Gate model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseGraduationGatePreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Graduation Gate render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseGraduationGatePreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Graduation Gate hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-graduation-gate"), "app.js is missing the First Pilot Expansion Rollout Reuse Graduation Gate copy action.");
assert(app.includes("Reuse graduation gate"), "First Pilot Expansion Rollout Reuse Graduation Gate should include the reuse graduation gate signal.");
assert(app.includes("Graduation readiness"), "First Pilot Expansion Rollout Reuse Graduation Gate should include the graduation readiness signal.");
assert(app.includes("Movement proof"), "First Pilot Expansion Rollout Reuse Graduation Gate should include the movement proof signal.");
assert(app.includes("Activation proof"), "First Pilot Expansion Rollout Reuse Graduation Gate should include the activation proof signal.");
assert(app.includes("Support proof"), "First Pilot Expansion Rollout Reuse Graduation Gate should include the support proof signal.");
assert(app.includes("Sponsor proof"), "First Pilot Expansion Rollout Reuse Graduation Gate should include the sponsor proof signal.");
assert(app.includes("Rollback proof"), "First Pilot Expansion Rollout Reuse Graduation Gate should include the rollback proof signal.");
assert(app.includes("Learning proof"), "First Pilot Expansion Rollout Reuse Graduation Gate should include the learning proof signal.");
assert(app.includes("Review proof"), "First Pilot Expansion Rollout Reuse Graduation Gate should include the review proof signal.");
assert(app.includes("Graduate reusable learning"), "First Pilot Expansion Rollout Reuse Graduation Gate should include the reusable graduation option.");
assert(app.includes("v786 first pilot expansion rollout reuse graduation gate"), "Build Phase is missing the v786 first pilot expansion rollout reuse graduation gate track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Outcome Monitor"), "First Pilot Expansion Rollout Reuse Outcome Monitor release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseOutcomeMonitorSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Outcome Monitor summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseOutcomeMonitor"), "app.js is missing the First Pilot Expansion Rollout Reuse Outcome Monitor model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseOutcomeMonitorPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Outcome Monitor render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseOutcomeMonitorPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Outcome Monitor hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-outcome-monitor"), "app.js is missing the First Pilot Expansion Rollout Reuse Outcome Monitor copy action.");
assert(app.includes("Reuse outcome monitor"), "First Pilot Expansion Rollout Reuse Outcome Monitor should include the reuse outcome monitor signal.");
assert(app.includes("Outcome movement"), "First Pilot Expansion Rollout Reuse Outcome Monitor should include the outcome movement signal.");
assert(app.includes("Activation proof"), "First Pilot Expansion Rollout Reuse Outcome Monitor should include the activation proof signal.");
assert(app.includes("Support signal"), "First Pilot Expansion Rollout Reuse Outcome Monitor should include the support signal.");
assert(app.includes("Sponsor signal"), "First Pilot Expansion Rollout Reuse Outcome Monitor should include the sponsor signal.");
assert(app.includes("Rollback watch"), "First Pilot Expansion Rollout Reuse Outcome Monitor should include the rollback watch signal.");
assert(app.includes("Learning confidence"), "First Pilot Expansion Rollout Reuse Outcome Monitor should include the learning confidence signal.");
assert(app.includes("Review cadence"), "First Pilot Expansion Rollout Reuse Outcome Monitor should include the review cadence signal.");
assert(app.includes("Continue reusable outcome watch"), "First Pilot Expansion Rollout Reuse Outcome Monitor should include the reusable outcome watch option.");
assert(app.includes("v785 first pilot expansion rollout reuse outcome monitor"), "Build Phase is missing the v785 first pilot expansion rollout reuse outcome monitor track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Activation Receipt"), "First Pilot Expansion Rollout Reuse Activation Receipt release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseActivationReceiptSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Activation Receipt summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseActivationReceipt"), "app.js is missing the First Pilot Expansion Rollout Reuse Activation Receipt model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseActivationReceiptPreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Activation Receipt render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseActivationReceiptPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Activation Receipt hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-activation-receipt"), "app.js is missing the First Pilot Expansion Rollout Reuse Activation Receipt copy action.");
assert(app.includes("Reuse activation receipt"), "First Pilot Expansion Rollout Reuse Activation Receipt should include the reuse activation receipt signal.");
assert(app.includes("Activation route"), "First Pilot Expansion Rollout Reuse Activation Receipt should include the activation route signal.");
assert(app.includes("Passport proof"), "First Pilot Expansion Rollout Reuse Activation Receipt should include the passport proof signal.");
assert(app.includes("Owner acceptance"), "First Pilot Expansion Rollout Reuse Activation Receipt should include the owner acceptance signal.");
assert(app.includes("Support lock"), "First Pilot Expansion Rollout Reuse Activation Receipt should include the support lock signal.");
assert(app.includes("Rollback lock"), "First Pilot Expansion Rollout Reuse Activation Receipt should include the rollback lock signal.");
assert(app.includes("Review timer"), "First Pilot Expansion Rollout Reuse Activation Receipt should include the review timer signal.");
assert(app.includes("Activation calm"), "First Pilot Expansion Rollout Reuse Activation Receipt should include the activation calm signal.");
assert(app.includes("Activate reusable guidance"), "First Pilot Expansion Rollout Reuse Activation Receipt should include the reusable guidance option.");
assert(app.includes("v784 first pilot expansion rollout reuse activation receipt"), "Build Phase is missing the v784 first pilot expansion rollout reuse activation receipt track.");
assert(app.includes("First Pilot Expansion Rollout Learning Passport"), "First Pilot Expansion Rollout Learning Passport release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutLearningPassportSummary"), "app.js is missing the First Pilot Expansion Rollout Learning Passport summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutLearningPassport"), "app.js is missing the First Pilot Expansion Rollout Learning Passport model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutLearningPassportPreview"), "app.js is missing the First Pilot Expansion Rollout Learning Passport render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutLearningPassportPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Learning Passport hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-learning-passport"), "app.js is missing the First Pilot Expansion Rollout Learning Passport copy action.");
assert(app.includes("Learning passport"), "First Pilot Expansion Rollout Learning Passport should include the learning passport signal.");
assert(app.includes("Passport route"), "First Pilot Expansion Rollout Learning Passport should include the passport route signal.");
assert(app.includes("Tenant boundary"), "First Pilot Expansion Rollout Learning Passport should include the tenant boundary signal.");
assert(app.includes("Proof bundle"), "First Pilot Expansion Rollout Learning Passport should include the proof bundle signal.");
assert(app.includes("Consent scope"), "First Pilot Expansion Rollout Learning Passport should include the consent scope signal.");
assert(app.includes("Support guardrail"), "First Pilot Expansion Rollout Learning Passport should include the support guardrail signal.");
assert(app.includes("Rollback anchor"), "First Pilot Expansion Rollout Learning Passport should include the rollback anchor signal.");
assert(app.includes("Expiry review"), "First Pilot Expansion Rollout Learning Passport should include the expiry review signal.");
assert(app.includes("Issue reusable passport"), "First Pilot Expansion Rollout Learning Passport should include the reusable passport option.");
assert(app.includes("v783 first pilot expansion rollout learning passport"), "Build Phase is missing the v783 first pilot expansion rollout learning passport track.");
assert(app.includes("First Pilot Expansion Rollout Learning Reuse Decision"), "First Pilot Expansion Rollout Learning Reuse Decision release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutLearningReuseDecisionSummary"), "app.js is missing the First Pilot Expansion Rollout Learning Reuse Decision summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutLearningReuseDecision"), "app.js is missing the First Pilot Expansion Rollout Learning Reuse Decision model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutLearningReuseDecisionPreview"), "app.js is missing the First Pilot Expansion Rollout Learning Reuse Decision render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutLearningReuseDecisionPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Learning Reuse Decision hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-learning-reuse-decision"), "app.js is missing the First Pilot Expansion Rollout Learning Reuse Decision copy action.");
assert(app.includes("Learning reuse decision"), "First Pilot Expansion Rollout Learning Reuse Decision should include the learning reuse decision signal.");
assert(app.includes("Reuse route"), "First Pilot Expansion Rollout Learning Reuse Decision should include the reuse route signal.");
assert(app.includes("Tenant-local hold"), "First Pilot Expansion Rollout Learning Reuse Decision should include the tenant-local hold signal.");
assert(app.includes("Retune route"), "First Pilot Expansion Rollout Learning Reuse Decision should include the retune route signal.");
assert(app.includes("Proof acceptance"), "First Pilot Expansion Rollout Learning Reuse Decision should include the proof acceptance signal.");
assert(app.includes("Support readiness"), "First Pilot Expansion Rollout Learning Reuse Decision should include the support readiness signal.");
assert(app.includes("Rollback route"), "First Pilot Expansion Rollout Learning Reuse Decision should include the rollback route signal.");
assert(app.includes("Approve reusable learning"), "First Pilot Expansion Rollout Learning Reuse Decision should include the reusable learning option.");
assert(app.includes("v782 first pilot expansion rollout learning reuse decision"), "Build Phase is missing the v782 first pilot expansion rollout learning reuse decision track.");
assert(app.includes("First Pilot Expansion Rollout Reuse Boundary Gate"), "First Pilot Expansion Rollout Reuse Boundary Gate release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseBoundaryGateSummary"), "app.js is missing the First Pilot Expansion Rollout Reuse Boundary Gate summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutReuseBoundaryGate"), "app.js is missing the First Pilot Expansion Rollout Reuse Boundary Gate model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutReuseBoundaryGatePreview"), "app.js is missing the First Pilot Expansion Rollout Reuse Boundary Gate render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutReuseBoundaryGatePreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Reuse Boundary Gate hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-reuse-boundary-gate"), "app.js is missing the First Pilot Expansion Rollout Reuse Boundary Gate copy action.");
assert(app.includes("Reuse boundary gate"), "First Pilot Expansion Rollout Reuse Boundary Gate should include the reuse boundary gate signal.");
assert(app.includes("Tenant-safe boundary"), "First Pilot Expansion Rollout Reuse Boundary Gate should include the tenant-safe boundary signal.");
assert(app.includes("Sponsor permission"), "First Pilot Expansion Rollout Reuse Boundary Gate should include the sponsor permission signal.");
assert(app.includes("Proof portability"), "First Pilot Expansion Rollout Reuse Boundary Gate should include the proof portability signal.");
assert(app.includes("Support portability"), "First Pilot Expansion Rollout Reuse Boundary Gate should include the support portability signal.");
assert(app.includes("Rollback guard"), "First Pilot Expansion Rollout Reuse Boundary Gate should include the rollback guard signal.");
assert(app.includes("Retune need"), "First Pilot Expansion Rollout Reuse Boundary Gate should include the retune need signal.");
assert(app.includes("Approve guarded reuse"), "First Pilot Expansion Rollout Reuse Boundary Gate should include the guarded reuse option.");
assert(app.includes("v781 first pilot expansion rollout reuse boundary gate"), "Build Phase is missing the v781 first pilot expansion rollout reuse boundary gate track.");
assert(app.includes("First Pilot Expansion Rollout Sponsor Pulse"), "First Pilot Expansion Rollout Sponsor Pulse release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutSponsorPulseSummary"), "app.js is missing the First Pilot Expansion Rollout Sponsor Pulse summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutSponsorPulse"), "app.js is missing the First Pilot Expansion Rollout Sponsor Pulse model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutSponsorPulsePreview"), "app.js is missing the First Pilot Expansion Rollout Sponsor Pulse render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutSponsorPulsePreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Sponsor Pulse hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-sponsor-pulse"), "app.js is missing the First Pilot Expansion Rollout Sponsor Pulse copy action.");
assert(app.includes("Rollout sponsor pulse"), "First Pilot Expansion Rollout Sponsor Pulse should include the rollout sponsor pulse signal.");
assert(app.includes("Sponsor response"), "First Pilot Expansion Rollout Sponsor Pulse should include the sponsor response signal.");
assert(app.includes("Value proof"), "First Pilot Expansion Rollout Sponsor Pulse should include the value proof signal.");
assert(app.includes("Support calm"), "First Pilot Expansion Rollout Sponsor Pulse should include the support calm signal.");
assert(app.includes("Rollback posture"), "First Pilot Expansion Rollout Sponsor Pulse should include the rollback posture signal.");
assert(app.includes("Next-scope ask"), "First Pilot Expansion Rollout Sponsor Pulse should include the next-scope ask signal.");
assert(app.includes("Executive clarity"), "First Pilot Expansion Rollout Sponsor Pulse should include the executive clarity signal.");
assert(app.includes("Learning consent"), "First Pilot Expansion Rollout Sponsor Pulse should include the learning consent signal.");
assert(app.includes("Send guarded sponsor pulse"), "First Pilot Expansion Rollout Sponsor Pulse should include the guarded sponsor pulse option.");
assert(app.includes("v780 first pilot expansion rollout sponsor pulse"), "Build Phase is missing the v780 first pilot expansion rollout sponsor pulse track.");
assert(app.includes("First Pilot Expansion Rollout Support Watch"), "First Pilot Expansion Rollout Support Watch release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutSupportWatchSummary"), "app.js is missing the First Pilot Expansion Rollout Support Watch summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutSupportWatch"), "app.js is missing the First Pilot Expansion Rollout Support Watch model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutSupportWatchPreview"), "app.js is missing the First Pilot Expansion Rollout Support Watch render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutSupportWatchPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Support Watch hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-support-watch"), "app.js is missing the First Pilot Expansion Rollout Support Watch copy action.");
assert(app.includes("Rollout support watch"), "First Pilot Expansion Rollout Support Watch should include the rollout support watch signal.");
assert(app.includes("Support pressure"), "First Pilot Expansion Rollout Support Watch should include the support pressure signal.");
assert(app.includes("Owner response"), "First Pilot Expansion Rollout Support Watch should include the owner response signal.");
assert(app.includes("Sponsor signal"), "First Pilot Expansion Rollout Support Watch should include the sponsor signal.");
assert(app.includes("Rollback readiness"), "First Pilot Expansion Rollout Support Watch should include the rollback readiness signal.");
assert(app.includes("Learning boundary"), "First Pilot Expansion Rollout Support Watch should include the learning boundary signal.");
assert(app.includes("Response window"), "First Pilot Expansion Rollout Support Watch should include the response window signal.");
assert(app.includes("Support calm"), "First Pilot Expansion Rollout Support Watch should include the support calm signal.");
assert(app.includes("Open guarded support watch"), "First Pilot Expansion Rollout Support Watch should include the guarded support watch option.");
assert(app.includes("v779 first pilot expansion rollout support watch"), "Build Phase is missing the v779 first pilot expansion rollout support watch track.");
assert(app.includes("First Pilot Expansion Rollout Outcome Learning Receipt"), "First Pilot Expansion Rollout Outcome Learning Receipt release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutOutcomeLearningReceiptSummary"), "app.js is missing the First Pilot Expansion Rollout Outcome Learning Receipt summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutOutcomeLearningReceipt"), "app.js is missing the First Pilot Expansion Rollout Outcome Learning Receipt model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutOutcomeLearningReceiptPreview"), "app.js is missing the First Pilot Expansion Rollout Outcome Learning Receipt render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutOutcomeLearningReceiptPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Outcome Learning Receipt hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-outcome-learning-receipt"), "app.js is missing the First Pilot Expansion Rollout Outcome Learning Receipt copy action.");
assert(app.includes("Outcome learning receipt"), "First Pilot Expansion Rollout Outcome Learning Receipt should include the outcome learning receipt signal.");
assert(app.includes("Outcome proof"), "First Pilot Expansion Rollout Outcome Learning Receipt should include the outcome proof signal.");
assert(app.includes("Support learning"), "First Pilot Expansion Rollout Outcome Learning Receipt should include the support learning signal.");
assert(app.includes("Sponsor response"), "First Pilot Expansion Rollout Outcome Learning Receipt should include the sponsor response signal.");
assert(app.includes("Rollback boundary"), "First Pilot Expansion Rollout Outcome Learning Receipt should include the rollback boundary signal.");
assert(app.includes("Tenant-safe reuse"), "First Pilot Expansion Rollout Outcome Learning Receipt should include the tenant-safe reuse signal.");
assert(app.includes("Next learning question"), "First Pilot Expansion Rollout Outcome Learning Receipt should include the next learning question signal.");
assert(app.includes("Receipt calm"), "First Pilot Expansion Rollout Outcome Learning Receipt should include the receipt calm signal.");
assert(app.includes("Release tenant-local learning receipt"), "First Pilot Expansion Rollout Outcome Learning Receipt should include the release tenant-local option.");
assert(app.includes("v778 first pilot expansion rollout outcome learning receipt"), "Build Phase is missing the v778 first pilot expansion rollout outcome learning receipt track.");
assert(app.includes("First Pilot Expansion Rollout First Review Room"), "First Pilot Expansion Rollout First Review Room release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutFirstReviewRoomSummary"), "app.js is missing the First Pilot Expansion Rollout First Review Room summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutFirstReviewRoom"), "app.js is missing the First Pilot Expansion Rollout First Review Room model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutFirstReviewRoomPreview"), "app.js is missing the First Pilot Expansion Rollout First Review Room render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutFirstReviewRoomPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout First Review Room hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-first-review-room"), "app.js is missing the First Pilot Expansion Rollout First Review Room copy action.");
assert(app.includes("First review room"), "First Pilot Expansion Rollout First Review Room should include the first review room signal.");
assert(app.includes("Movement proof"), "First Pilot Expansion Rollout First Review Room should include the movement proof signal.");
assert(app.includes("Support load"), "First Pilot Expansion Rollout First Review Room should include the support load signal.");
assert(app.includes("Sponsor signal"), "First Pilot Expansion Rollout First Review Room should include the sponsor signal.");
assert(app.includes("Rollback watch"), "First Pilot Expansion Rollout First Review Room should include the rollback watch signal.");
assert(app.includes("Learning boundary"), "First Pilot Expansion Rollout First Review Room should include the learning boundary signal.");
assert(app.includes("Next scope"), "First Pilot Expansion Rollout First Review Room should include the next scope signal.");
assert(app.includes("Review calm"), "First Pilot Expansion Rollout First Review Room should include the review calm signal.");
assert(app.includes("Open first review room"), "First Pilot Expansion Rollout First Review Room should include the open first review option.");
assert(app.includes("v777 first pilot expansion rollout first review room"), "Build Phase is missing the v777 first pilot expansion rollout first review room track.");
assert(app.includes("First Pilot Expansion Rollout Launch Gate"), "First Pilot Expansion Rollout Launch Gate release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutLaunchGateSummary"), "app.js is missing the First Pilot Expansion Rollout Launch Gate summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutLaunchGate"), "app.js is missing the First Pilot Expansion Rollout Launch Gate model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutLaunchGatePreview"), "app.js is missing the First Pilot Expansion Rollout Launch Gate render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutLaunchGatePreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Launch Gate hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-launch-gate"), "app.js is missing the First Pilot Expansion Rollout Launch Gate copy action.");
assert(app.includes("Rollout launch gate"), "First Pilot Expansion Rollout Launch Gate should include the rollout launch gate signal.");
assert(app.includes("Sponsor consent"), "First Pilot Expansion Rollout Launch Gate should include the sponsor consent signal.");
assert(app.includes("Support capacity"), "First Pilot Expansion Rollout Launch Gate should include the support capacity signal.");
assert(app.includes("Rollback proof"), "First Pilot Expansion Rollout Launch Gate should include the rollback proof signal.");
assert(app.includes("Date confidence"), "First Pilot Expansion Rollout Launch Gate should include the date confidence signal.");
assert(app.includes("Outcome review"), "First Pilot Expansion Rollout Launch Gate should include the outcome review signal.");
assert(app.includes("Privacy boundary"), "First Pilot Expansion Rollout Launch Gate should include the privacy boundary signal.");
assert(app.includes("Launch calm"), "First Pilot Expansion Rollout Launch Gate should include the launch calm signal.");
assert(app.includes("Open rollout launch gate"), "First Pilot Expansion Rollout Launch Gate should include the open rollout launch gate option.");
assert(app.includes("v776 first pilot expansion rollout launch gate"), "Build Phase is missing the v776 first pilot expansion rollout launch gate track.");
assert(app.includes("First Pilot Expansion Rollout Plan Receipt"), "First Pilot Expansion Rollout Plan Receipt release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutPlanReceiptSummary"), "app.js is missing the First Pilot Expansion Rollout Plan Receipt summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRolloutPlanReceipt"), "app.js is missing the First Pilot Expansion Rollout Plan Receipt model.");
assert(app.includes("function renderCommandFirstPilotExpansionRolloutPlanReceiptPreview"), "app.js is missing the First Pilot Expansion Rollout Plan Receipt render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRolloutPlanReceiptPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Rollout Plan Receipt hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-rollout-plan-receipt"), "app.js is missing the First Pilot Expansion Rollout Plan Receipt copy action.");
assert(app.includes("Rollout plan receipt"), "First Pilot Expansion Rollout Plan Receipt should include the rollout plan receipt signal.");
assert(app.includes("Rollout owner"), "First Pilot Expansion Rollout Plan Receipt should include the rollout owner signal.");
assert(app.includes("Start window"), "First Pilot Expansion Rollout Plan Receipt should include the start window signal.");
assert(app.includes("Support posture"), "First Pilot Expansion Rollout Plan Receipt should include the support posture signal.");
assert(app.includes("Rollback proof"), "First Pilot Expansion Rollout Plan Receipt should include the rollback proof signal.");
assert(app.includes("Sponsor-safe scope"), "First Pilot Expansion Rollout Plan Receipt should include the sponsor-safe scope signal.");
assert(app.includes("Outcome review"), "First Pilot Expansion Rollout Plan Receipt should include the outcome review signal.");
assert(app.includes("Plan calm"), "First Pilot Expansion Rollout Plan Receipt should include the plan calm signal.");
assert(app.includes("Issue rollout plan receipt"), "First Pilot Expansion Rollout Plan Receipt should include the issue rollout plan receipt option.");
assert(app.includes("v775 first pilot expansion rollout plan receipt"), "Build Phase is missing the v775 first pilot expansion rollout plan receipt track.");
assert(app.includes("First Pilot Expansion Renewal Decision Receipt"), "First Pilot Expansion Renewal Decision Receipt release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRenewalDecisionReceiptSummary"), "app.js is missing the First Pilot Expansion Renewal Decision Receipt summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRenewalDecisionReceipt"), "app.js is missing the First Pilot Expansion Renewal Decision Receipt model.");
assert(app.includes("function renderCommandFirstPilotExpansionRenewalDecisionReceiptPreview"), "app.js is missing the First Pilot Expansion Renewal Decision Receipt render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRenewalDecisionReceiptPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Renewal Decision Receipt hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-renewal-decision-receipt"), "app.js is missing the First Pilot Expansion Renewal Decision Receipt copy action.");
assert(app.includes("Renewal decision receipt"), "First Pilot Expansion Renewal Decision Receipt should include the renewal decision receipt signal.");
assert(app.includes("Decision posture"), "First Pilot Expansion Renewal Decision Receipt should include the decision posture signal.");
assert(app.includes("Sponsor answer"), "First Pilot Expansion Renewal Decision Receipt should include the sponsor answer signal.");
assert(app.includes("Renewal choice"), "First Pilot Expansion Renewal Decision Receipt should include the renewal choice signal.");
assert(app.includes("Expansion choice"), "First Pilot Expansion Renewal Decision Receipt should include the expansion choice signal.");
assert(app.includes("Proof acceptance"), "First Pilot Expansion Renewal Decision Receipt should include the proof acceptance signal.");
assert(app.includes("Support commitment"), "First Pilot Expansion Renewal Decision Receipt should include the support commitment signal.");
assert(app.includes("Rollback condition"), "First Pilot Expansion Renewal Decision Receipt should include the rollback condition signal.");
assert(app.includes("Issue renewal decision receipt"), "First Pilot Expansion Renewal Decision Receipt should include the issue renewal decision receipt option.");
assert(app.includes("v774 first pilot expansion renewal decision receipt"), "Build Phase is missing the v774 first pilot expansion renewal decision receipt track.");
assert(app.includes("First Pilot Expansion Renewal Readiness Room"), "First Pilot Expansion Renewal Readiness Room release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRenewalReadinessRoomSummary"), "app.js is missing the First Pilot Expansion Renewal Readiness Room summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRenewalReadinessRoom"), "app.js is missing the First Pilot Expansion Renewal Readiness Room model.");
assert(app.includes("function renderCommandFirstPilotExpansionRenewalReadinessRoomPreview"), "app.js is missing the First Pilot Expansion Renewal Readiness Room render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRenewalReadinessRoomPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Renewal Readiness Room hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-renewal-readiness-room"), "app.js is missing the First Pilot Expansion Renewal Readiness Room copy action.");
assert(app.includes("Renewal readiness room"), "First Pilot Expansion Renewal Readiness Room should include the renewal readiness room signal.");
assert(app.includes("Readiness decision"), "First Pilot Expansion Renewal Readiness Room should include the readiness decision signal.");
assert(app.includes("Proof confidence"), "First Pilot Expansion Renewal Readiness Room should include the proof confidence signal.");
assert(app.includes("Sponsor readiness"), "First Pilot Expansion Renewal Readiness Room should include the sponsor readiness signal.");
assert(app.includes("Support capacity"), "First Pilot Expansion Renewal Readiness Room should include the support capacity signal.");
assert(app.includes("Value continuity"), "First Pilot Expansion Renewal Readiness Room should include the value continuity signal.");
assert(app.includes("Expansion posture"), "First Pilot Expansion Renewal Readiness Room should include the expansion posture signal.");
assert(app.includes("Decision calm"), "First Pilot Expansion Renewal Readiness Room should include the decision calm signal.");
assert(app.includes("Open renewal readiness room"), "First Pilot Expansion Renewal Readiness Room should include the open renewal readiness room option.");
assert(app.includes("v773 first pilot expansion renewal readiness room"), "Build Phase is missing the v773 first pilot expansion renewal readiness room track.");
assert(app.includes("First Pilot Expansion Renewal Proof Bridge"), "First Pilot Expansion Renewal Proof Bridge release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionRenewalProofBridgeSummary"), "app.js is missing the First Pilot Expansion Renewal Proof Bridge summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionRenewalProofBridge"), "app.js is missing the First Pilot Expansion Renewal Proof Bridge model.");
assert(app.includes("function renderCommandFirstPilotExpansionRenewalProofBridgePreview"), "app.js is missing the First Pilot Expansion Renewal Proof Bridge render path.");
assert(app.includes("${renderCommandFirstPilotExpansionRenewalProofBridgePreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Renewal Proof Bridge hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-renewal-proof-bridge"), "app.js is missing the First Pilot Expansion Renewal Proof Bridge copy action.");
assert(app.includes("Renewal proof bridge"), "First Pilot Expansion Renewal Proof Bridge should include the renewal proof bridge signal.");
assert(app.includes("Renewal proof"), "First Pilot Expansion Renewal Proof Bridge should include the renewal proof signal.");
assert(app.includes("Sponsor continuity"), "First Pilot Expansion Renewal Proof Bridge should include the sponsor continuity signal.");
assert(app.includes("Value bridge"), "First Pilot Expansion Renewal Proof Bridge should include the value bridge signal.");
assert(app.includes("Support posture"), "First Pilot Expansion Renewal Proof Bridge should include the support posture signal.");
assert(app.includes("Expansion-safe next step"), "First Pilot Expansion Renewal Proof Bridge should include the expansion-safe next step signal.");
assert(app.includes("Proof repair lane"), "First Pilot Expansion Renewal Proof Bridge should include the proof repair lane signal.");
assert(app.includes("Bridge calm"), "First Pilot Expansion Renewal Proof Bridge should include the bridge calm signal.");
assert(app.includes("Open renewal proof bridge"), "First Pilot Expansion Renewal Proof Bridge should include the open renewal proof bridge option.");
assert(app.includes("v772 first pilot expansion renewal proof bridge"), "Build Phase is missing the v772 first pilot expansion renewal proof bridge track.");
assert(app.includes("First Pilot Expansion Sponsor Outcome Receipt"), "First Pilot Expansion Sponsor Outcome Receipt release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionSponsorOutcomeReceiptSummary"), "app.js is missing the First Pilot Expansion Sponsor Outcome Receipt summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionSponsorOutcomeReceipt"), "app.js is missing the First Pilot Expansion Sponsor Outcome Receipt model.");
assert(app.includes("function renderCommandFirstPilotExpansionSponsorOutcomeReceiptPreview"), "app.js is missing the First Pilot Expansion Sponsor Outcome Receipt render path.");
assert(app.includes("${renderCommandFirstPilotExpansionSponsorOutcomeReceiptPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Sponsor Outcome Receipt hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-sponsor-outcome-receipt"), "app.js is missing the First Pilot Expansion Sponsor Outcome Receipt copy action.");
assert(app.includes("Sponsor outcome receipt"), "First Pilot Expansion Sponsor Outcome Receipt should include the sponsor outcome receipt signal.");
assert(app.includes("Sponsor outcome"), "First Pilot Expansion Sponsor Outcome Receipt should include the sponsor outcome signal.");
assert(app.includes("Value confirmation"), "First Pilot Expansion Sponsor Outcome Receipt should include the value confirmation signal.");
assert(app.includes("Consent trail"), "First Pilot Expansion Sponsor Outcome Receipt should include the consent trail signal.");
assert(app.includes("Support acceptance"), "First Pilot Expansion Sponsor Outcome Receipt should include the support acceptance signal.");
assert(app.includes("Rollback receipt"), "First Pilot Expansion Sponsor Outcome Receipt should include the rollback receipt signal.");
assert(app.includes("Renewal signal"), "First Pilot Expansion Sponsor Outcome Receipt should include the renewal signal.");
assert(app.includes("Reuse boundary"), "First Pilot Expansion Sponsor Outcome Receipt should include the reuse boundary signal.");
assert(app.includes("Issue sponsor outcome receipt"), "First Pilot Expansion Sponsor Outcome Receipt should include the issue sponsor outcome receipt option.");
assert(app.includes("v771 first pilot expansion sponsor outcome receipt"), "Build Phase is missing the v771 first pilot expansion sponsor outcome receipt track.");
assert(app.includes("First Pilot Expansion Learning Release Gate"), "First Pilot Expansion Learning Release Gate release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionLearningReleaseGateSummary"), "app.js is missing the First Pilot Expansion Learning Release Gate summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionLearningReleaseGate"), "app.js is missing the First Pilot Expansion Learning Release Gate model.");
assert(app.includes("function renderCommandFirstPilotExpansionLearningReleaseGatePreview"), "app.js is missing the First Pilot Expansion Learning Release Gate render path.");
assert(app.includes("${renderCommandFirstPilotExpansionLearningReleaseGatePreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Learning Release Gate hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-learning-release-gate"), "app.js is missing the First Pilot Expansion Learning Release Gate copy action.");
assert(app.includes("Learning release gate"), "First Pilot Expansion Learning Release Gate should include the learning release gate signal.");
assert(app.includes("Tenant-local learning"), "First Pilot Expansion Learning Release Gate should include the tenant-local learning signal.");
assert(app.includes("Guarded reuse"), "First Pilot Expansion Learning Release Gate should include the guarded reuse signal.");
assert(app.includes("Proof hold"), "First Pilot Expansion Learning Release Gate should include the proof hold signal.");
assert(app.includes("Privacy boundary"), "First Pilot Expansion Learning Release Gate should include the privacy boundary signal.");
assert(app.includes("Canary readiness"), "First Pilot Expansion Learning Release Gate should include the canary readiness signal.");
assert(app.includes("Retune queue"), "First Pilot Expansion Learning Release Gate should include the retune queue signal.");
assert(app.includes("Release calm"), "First Pilot Expansion Learning Release Gate should include the release calm signal.");
assert(app.includes("Release guarded learning"), "First Pilot Expansion Learning Release Gate should include the release guarded learning option.");
assert(app.includes("v770 first pilot expansion learning release gate"), "Build Phase is missing the v770 first pilot expansion learning release gate track.");assert(app.includes("First Pilot Expansion Outcome Brief"), "First Pilot Expansion Outcome Brief release label is missing.");
assert(app.includes("function buildCommandFirstPilotExpansionOutcomeBriefSummary"), "app.js is missing the First Pilot Expansion Outcome Brief summary model.");
assert(app.includes("function buildCommandFirstPilotExpansionOutcomeBrief"), "app.js is missing the First Pilot Expansion Outcome Brief model.");
assert(app.includes("function renderCommandFirstPilotExpansionOutcomeBriefPreview"), "app.js is missing the First Pilot Expansion Outcome Brief render path.");
assert(app.includes("${renderCommandFirstPilotExpansionOutcomeBriefPreview(model, autopilot)}"), "Command Center is missing the First Pilot Expansion Outcome Brief hidden render path.");
assert(app.includes("copy-command-first-pilot-expansion-outcome-brief"), "app.js is missing the First Pilot Expansion Outcome Brief copy action.");
assert(app.includes("Expansion outcome brief"), "First Pilot Expansion Outcome Brief should include the expansion outcome brief signal.");
assert(app.includes("Outcome proof"), "First Pilot Expansion Outcome Brief should include the outcome proof signal.");
assert(app.includes("Sponsor quote"), "First Pilot Expansion Outcome Brief should include the sponsor quote signal.");
assert(app.includes("Support learning"), "First Pilot Expansion Outcome Brief should include the support learning signal.");
assert(app.includes("Rollback posture"), "First Pilot Expansion Outcome Brief should include the rollback posture signal.");
assert(app.includes("Next-scope guidance"), "First Pilot Expansion Outcome Brief should include the next-scope guidance signal.");
assert(app.includes("Learning boundary"), "First Pilot Expansion Outcome Brief should include the learning boundary signal.");
assert(app.includes("First-review signal"), "First Pilot Expansion Outcome Brief should include the first-review signal.");
assert(app.includes("Publish outcome brief"), "First Pilot Expansion Outcome Brief should include the publish outcome brief option.");
assert(app.includes("v769 first pilot expansion outcome brief"), "Build Phase is missing the v769 first pilot expansion outcome brief track.");assert(app.includes("First Pilot Sponsor Decision Watch"), "First Pilot Sponsor Decision Watch release label is missing.");
assert(app.includes("function buildCommandFirstPilotSponsorDecisionWatchSummary"), "app.js is missing the First Pilot Sponsor Decision Watch summary model.");
assert(app.includes("function buildCommandFirstPilotSponsorDecisionWatch"), "app.js is missing the First Pilot Sponsor Decision Watch model.");
assert(app.includes("function renderCommandFirstPilotSponsorDecisionWatchPreview"), "app.js is missing the First Pilot Sponsor Decision Watch render path.");
assert(app.includes("${renderCommandFirstPilotSponsorDecisionWatchPreview(model, autopilot)}"), "Command Center is missing the First Pilot Sponsor Decision Watch hidden render path.");
assert(app.includes("copy-command-first-pilot-sponsor-decision-watch"), "app.js is missing the First Pilot Sponsor Decision Watch copy action.");
assert(app.includes("Sponsor decision watch"), "First Pilot Sponsor Decision Watch should include the sponsor decision watch signal.");
assert(app.includes("Sponsor answer"), "First Pilot Sponsor Decision Watch should include the sponsor answer signal.");
assert(app.includes("Decision proof"), "First Pilot Sponsor Decision Watch should include the decision proof signal.");
assert(app.includes("Buyer-safe ask"), "First Pilot Sponsor Decision Watch should include the buyer-safe ask signal.");
assert(app.includes("Support confidence"), "First Pilot Sponsor Decision Watch should include the support confidence signal.");
assert(app.includes("Rollback acceptance"), "First Pilot Sponsor Decision Watch should include the rollback acceptance signal.");
assert(app.includes("Commercial boundary"), "First Pilot Sponsor Decision Watch should include the commercial boundary signal.");
assert(app.includes("Next-scope signal"), "First Pilot Sponsor Decision Watch should include the next-scope signal.");
assert(app.includes("Record sponsor decision"), "First Pilot Sponsor Decision Watch should include the record sponsor decision option.");
assert(app.includes("v768 first pilot sponsor decision watch"), "Build Phase is missing the v768 first pilot sponsor decision watch track.");
assert(app.includes("let renderModelCache = null;"), "app.js is missing the per-render model cache used for route stability.");
assert(app.includes('cachedRenderModel("pursuitAutopilot", () => buildPursuitAutopilotModel())'), "Autopilot route should reuse the cached render model.");
assert(app.includes("const healthScore = Math.round(actionScore * 0.3 + evidenceScore * 0.25 + contractScore * 0.25 + outcomeScore * 0.2);"), "Autopilot should compute lightweight command health without building the full Command Center model.");
assert(app.includes("First Pilot Learning Release Gate"), "First Pilot Learning Release Gate release label is missing.");
assert(app.includes("function buildCommandFirstPilotLearningReleaseGate"), "app.js is missing the First Pilot Learning Release Gate model.");
assert(app.includes("function renderCommandFirstPilotLearningReleaseGatePreview"), "app.js is missing the First Pilot Learning Release Gate render path.");
assert(app.includes("${renderCommandFirstPilotLearningReleaseGatePreview(model, autopilot)}"), "Command Center is missing the First Pilot Learning Release Gate hidden render path.");
assert(app.includes("copy-command-first-pilot-learning-release-gate"), "app.js is missing the First Pilot Learning Release Gate copy action.");
assert(app.includes("Learning release"), "First Pilot Learning Release Gate should include the learning release signal.");
assert(app.includes("Tenant boundary"), "First Pilot Learning Release Gate should include the tenant boundary signal.");
assert(app.includes("Proof readiness"), "First Pilot Learning Release Gate should include the proof readiness signal.");
assert(app.includes("Sponsor consent"), "First Pilot Learning Release Gate should include the sponsor consent signal.");
assert(app.includes("Support readiness"), "First Pilot Learning Release Gate should include the support readiness signal.");
assert(app.includes("Rollback route"), "First Pilot Learning Release Gate should include the rollback route signal.");
assert(app.includes("Canary posture"), "First Pilot Learning Release Gate should include the canary posture signal.");
assert(app.includes("Retune queue"), "First Pilot Learning Release Gate should include the retune queue signal.");
assert(app.includes("Release with guardrails"), "First Pilot Learning Release Gate should include the release with guardrails option.");
assert(app.includes("v761 first pilot learning release gate"), "Build Phase is missing the v761 first pilot learning release gate track.");
assert(app.includes("First Pilot Sponsor Decision Receipt"), "First Pilot Sponsor Decision Receipt release label is missing.");
assert(app.includes("function buildCommandFirstPilotSponsorDecisionReceipt"), "app.js is missing the First Pilot Sponsor Decision Receipt model.");
assert(app.includes("function renderCommandFirstPilotSponsorDecisionReceiptPreview"), "app.js is missing the First Pilot Sponsor Decision Receipt render path.");
assert(app.includes("${renderCommandFirstPilotSponsorDecisionReceiptPreview(model, autopilot)}"), "Command Center is missing the First Pilot Sponsor Decision Receipt hidden render path.");
assert(app.includes("copy-command-first-pilot-sponsor-decision-receipt"), "app.js is missing the First Pilot Sponsor Decision Receipt copy action.");
assert(app.includes("Sponsor decision"), "First Pilot Sponsor Decision Receipt should include the sponsor decision signal.");
assert(app.includes("Decision ask"), "First Pilot Sponsor Decision Receipt should include the decision ask signal.");
assert(app.includes("Accepted proof"), "First Pilot Sponsor Decision Receipt should include the accepted proof signal.");
assert(app.includes("Commercial boundary"), "First Pilot Sponsor Decision Receipt should include the commercial boundary signal.");
assert(app.includes("Support commitment"), "First Pilot Sponsor Decision Receipt should include the support commitment signal.");
assert(app.includes("Rollback acceptance"), "First Pilot Sponsor Decision Receipt should include the rollback acceptance signal.");
assert(app.includes("Next owner"), "First Pilot Sponsor Decision Receipt should include the next owner signal.");
assert(app.includes("Next review"), "First Pilot Sponsor Decision Receipt should include the next review signal.");
assert(app.includes("Approve sponsor decision"), "First Pilot Sponsor Decision Receipt should include the approve sponsor decision option.");
assert(app.includes("v760 first pilot sponsor decision receipt"), "Build Phase is missing the v760 first pilot sponsor decision receipt track.");
assert(app.includes("First Pilot Outcome Watch Room"), "First Pilot Outcome Watch Room release label is missing.");
assert(app.includes("function buildCommandFirstPilotOutcomeWatchRoom"), "app.js is missing the First Pilot Outcome Watch Room model.");
assert(app.includes("function renderCommandFirstPilotOutcomeWatchRoomPreview"), "app.js is missing the First Pilot Outcome Watch Room render path.");
assert(app.includes("${renderCommandFirstPilotOutcomeWatchRoomPreview(model, autopilot)}"), "Command Center is missing the First Pilot Outcome Watch Room hidden render path.");
assert(app.includes("copy-command-first-pilot-outcome-watch-room"), "app.js is missing the First Pilot Outcome Watch Room copy action.");
assert(app.includes("Outcome watch"), "First Pilot Outcome Watch Room should include the outcome watch signal.");
assert(app.includes("Movement signal"), "First Pilot Outcome Watch Room should include the movement signal.");
assert(app.includes("Sponsor response"), "First Pilot Outcome Watch Room should include the sponsor response signal.");
assert(app.includes("Support events"), "First Pilot Outcome Watch Room should include the support events signal.");
assert(app.includes("Billing proof"), "First Pilot Outcome Watch Room should include the billing proof signal.");
assert(app.includes("Rollback posture"), "First Pilot Outcome Watch Room should include the rollback posture signal.");
assert(app.includes("First-review outcome"), "First Pilot Outcome Watch Room should include the first-review outcome signal.");
assert(app.includes("Learning fit"), "First Pilot Outcome Watch Room should include the learning fit signal.");
assert(app.includes("Outcome watch ready"), "First Pilot Outcome Watch Room should include the outcome watch ready decision.");
assert(app.includes("v759 first pilot outcome watch room"), "Build Phase is missing the v759 first pilot outcome watch room track.");
assert(app.includes("First Pilot Learning Memory Seed"), "First Pilot Learning Memory Seed release label is missing.");
assert(app.includes("function buildCommandFirstPilotLearningMemorySeed"), "app.js is missing the First Pilot Learning Memory Seed model.");
assert(app.includes("function renderCommandFirstPilotLearningMemorySeedPreview"), "app.js is missing the First Pilot Learning Memory Seed render path.");
assert(app.includes("${renderCommandFirstPilotLearningMemorySeedPreview(model, autopilot)}"), "Command Center is missing the First Pilot Learning Memory Seed hidden render path.");
assert(app.includes("copy-command-first-pilot-learning-memory-seed"), "app.js is missing the First Pilot Learning Memory Seed copy action.");
assert(app.includes("Learning seed"), "First Pilot Learning Memory Seed should include the learning seed signal.");
assert(app.includes("Outcome question"), "First Pilot Learning Memory Seed should include the outcome question signal.");
assert(app.includes("Proof boundary"), "First Pilot Learning Memory Seed should include the proof boundary signal.");
assert(app.includes("Privacy boundary"), "First Pilot Learning Memory Seed should include the privacy boundary signal.");
assert(app.includes("Reuse guard"), "First Pilot Learning Memory Seed should include the reuse guard signal.");
assert(app.includes("Feedback loop"), "First Pilot Learning Memory Seed should include the feedback loop signal.");
assert(app.includes("Support learning"), "First Pilot Learning Memory Seed should include the support learning signal.");
assert(app.includes("Sponsor memory"), "First Pilot Learning Memory Seed should include the sponsor memory signal.");
assert(app.includes("Seed learning memory"), "First Pilot Learning Memory Seed should include the seed learning memory decision.");
assert(app.includes("v758 first pilot learning memory seed"), "Build Phase is missing the v758 first pilot learning memory seed track.");
assert(app.includes("First Pilot Sponsor Readout Pack"), "First Pilot Sponsor Readout Pack release label is missing.");
assert(app.includes("function buildCommandFirstPilotSponsorReadoutPack"), "app.js is missing the First Pilot Sponsor Readout Pack model.");
assert(app.includes("function renderCommandFirstPilotSponsorReadoutPackPreview"), "app.js is missing the First Pilot Sponsor Readout Pack render path.");
assert(app.includes("${renderCommandFirstPilotSponsorReadoutPackPreview(model, autopilot)}"), "Command Center is missing the First Pilot Sponsor Readout Pack hidden render path.");
assert(app.includes("copy-command-first-pilot-sponsor-readout-pack"), "app.js is missing the First Pilot Sponsor Readout Pack copy action.");
assert(app.includes("Sponsor score"), "First Pilot Sponsor Readout Pack should include the sponsor score signal.");
assert(app.includes("Executive story"), "First Pilot Sponsor Readout Pack should include the executive story signal.");
assert(app.includes("Value proof"), "First Pilot Sponsor Readout Pack should include the value proof signal.");
assert(app.includes("Launch control"), "First Pilot Sponsor Readout Pack should include the launch control signal.");
assert(app.includes("Billing confidence"), "First Pilot Sponsor Readout Pack should include the billing confidence signal.");
assert(app.includes("Support calm"), "First Pilot Sponsor Readout Pack should include the support calm signal.");
assert(app.includes("Risk posture"), "First Pilot Sponsor Readout Pack should include the risk posture signal.");
assert(app.includes("Decision ask"), "First Pilot Sponsor Readout Pack should include the decision ask signal.");
assert(app.includes("Sponsor readout ready"), "First Pilot Sponsor Readout Pack should include the sponsor readout ready decision.");
assert(app.includes("v757 first pilot sponsor readout pack"), "Build Phase is missing the v757 first pilot sponsor readout pack track.");
assert(app.includes("Pilot Launch Day Control Room"), "Pilot Launch Day Control Room release label is missing.");
assert(app.includes("function buildCommandPilotLaunchDayControlRoom"), "app.js is missing the Pilot Launch Day Control Room model.");
assert(app.includes("function renderCommandPilotLaunchDayControlRoomPreview"), "app.js is missing the Pilot Launch Day Control Room render path.");
assert(app.includes("${renderCommandPilotLaunchDayControlRoomPreview(model, autopilot)}"), "Command Center is missing the Pilot Launch Day Control Room hidden render path.");
assert(app.includes("copy-command-pilot-launch-day-control-room"), "app.js is missing the Pilot Launch Day Control Room copy action.");
assert(app.includes("Launch-day score"), "Pilot Launch Day Control Room should include the launch-day score signal.");
assert(app.includes("Evidence locker"), "Pilot Launch Day Control Room should include the evidence locker signal.");
assert(app.includes("Owner command"), "Pilot Launch Day Control Room should include the owner command signal.");
assert(app.includes("Billing proof"), "Pilot Launch Day Control Room should include the billing proof signal.");
assert(app.includes("Support route"), "Pilot Launch Day Control Room should include the support route signal.");
assert(app.includes("Rollback proof"), "Pilot Launch Day Control Room should include the rollback proof signal.");
assert(app.includes("Day-one watch"), "Pilot Launch Day Control Room should include the day-one watch signal.");
assert(app.includes("Launch day ready"), "Pilot Launch Day Control Room should include the launch day ready decision.");
assert(app.includes("v756 pilot launch day control room"), "Build Phase is missing the v756 pilot launch day control room track.");
assert(app.includes("First Pilot Launch Evidence Locker"), "First Pilot Launch Evidence Locker release label is missing.");
assert(app.includes("function buildCommandFirstPilotLaunchEvidenceLocker"), "app.js is missing the First Pilot Launch Evidence Locker model.");
assert(app.includes("function renderCommandFirstPilotLaunchEvidenceLockerPreview"), "app.js is missing the First Pilot Launch Evidence Locker render path.");
assert(app.includes("${renderCommandFirstPilotLaunchEvidenceLockerPreview(model, autopilot)}"), "Command Center is missing the First Pilot Launch Evidence Locker hidden render path.");
assert(app.includes("copy-command-first-pilot-launch-evidence-locker"), "app.js is missing the First Pilot Launch Evidence Locker copy action.");
assert(app.includes("Source proof"), "First Pilot Launch Evidence Locker should include the source proof signal.");
assert(app.includes("Rehearsal receipt"), "First Pilot Launch Evidence Locker should include the rehearsal receipt signal.");
assert(app.includes("Access activation"), "First Pilot Launch Evidence Locker should include the access activation signal.");
assert(app.includes("Support proof"), "First Pilot Launch Evidence Locker should include the support proof signal.");
assert(app.includes("Rollback proof"), "First Pilot Launch Evidence Locker should include the rollback proof signal.");
assert(app.includes("Sponsor trail"), "First Pilot Launch Evidence Locker should include the sponsor trail signal.");
assert(app.includes("Audit retrieval"), "First Pilot Launch Evidence Locker should include the audit retrieval signal.");
assert(app.includes("Seal evidence locker"), "First Pilot Launch Evidence Locker should include the seal decision.");
assert(app.includes("v755 first pilot launch evidence locker"), "Build Phase is missing the v755 first pilot launch evidence locker track.");
assert(app.includes("First Pilot Launch Rehearsal"), "First Pilot Launch Rehearsal release label is missing.");
assert(app.includes("function buildCommandFirstPilotLaunchRehearsal"), "app.js is missing the First Pilot Launch Rehearsal model.");
assert(app.includes("function renderCommandFirstPilotLaunchRehearsalPreview"), "app.js is missing the First Pilot Launch Rehearsal render path.");
assert(app.includes("${renderCommandFirstPilotLaunchRehearsalPreview(model, autopilot)}"), "Command Center is missing the First Pilot Launch Rehearsal hidden render path.");
assert(app.includes("copy-command-first-pilot-launch-rehearsal"), "app.js is missing the First Pilot Launch Rehearsal copy action.");
assert(app.includes("Launch script"), "First Pilot Launch Rehearsal should include the launch script signal.");
assert(app.includes("Support route"), "First Pilot Launch Rehearsal should include the support route signal.");
assert(app.includes("Rollback drill"), "First Pilot Launch Rehearsal should include the rollback drill signal.");
assert(app.includes("First-review proof"), "First Pilot Launch Rehearsal should include the first-review proof signal.");
assert(app.includes("Day-one watch"), "First Pilot Launch Rehearsal should include the day-one watch signal.");
assert(app.includes("Rehearsal ready"), "First Pilot Launch Rehearsal should include the rehearsal ready decision.");
assert(app.includes("v754 first pilot launch rehearsal"), "Build Phase is missing the v754 first pilot launch rehearsal track.");
assert(app.includes("Pilot Readiness Board Pack"), "Pilot Readiness Board Pack release label is missing.");
assert(app.includes("function buildCommandPilotReadinessBoardPack"), "app.js is missing the Pilot Readiness Board Pack model.");
assert(app.includes("function renderCommandPilotReadinessBoardPackPreview"), "app.js is missing the Pilot Readiness Board Pack render path.");
assert(app.includes("${renderCommandPilotReadinessBoardPackPreview(model, autopilot)}"), "Command Center is missing the Pilot Readiness Board Pack hidden render path.");
assert(app.includes("copy-command-pilot-readiness-board-pack"), "app.js is missing the Pilot Readiness Board Pack copy action.");
assert(app.includes("First-pilot gates"), "Pilot Readiness Board Pack should include the first-pilot gates signal.");
assert(app.includes("Owner route"), "Pilot Readiness Board Pack should include the owner route signal.");
assert(app.includes("Billing route"), "Pilot Readiness Board Pack should include the billing route signal.");
assert(app.includes("Rollback receipt"), "Pilot Readiness Board Pack should include the rollback receipt signal.");
assert(app.includes("Proof route"), "Pilot Readiness Board Pack should include the proof route signal.");
assert(app.includes("Board agenda"), "Pilot Readiness Board Pack should include the board agenda signal.");
assert(app.includes("Board ready"), "Pilot Readiness Board Pack should include the board ready decision.");
assert(app.includes("v753 pilot readiness board pack"), "Build Phase is missing the v753 pilot readiness board pack track.");
assert(app.includes("Private SaaS Handoff Pack"), "Private SaaS Handoff Pack release label is missing.");
assert(app.includes("function buildCommandPrivateSaasHandoffPack"), "app.js is missing the Private SaaS Handoff Pack model.");
assert(app.includes("function renderCommandPrivateSaasHandoffPackPreview"), "app.js is missing the Private SaaS Handoff Pack render path.");
assert(app.includes("${renderCommandPrivateSaasHandoffPackPreview(model, autopilot)}"), "Command Center is missing the Private SaaS Handoff Pack hidden render path.");
assert(app.includes("copy-command-private-saas-handoff-pack"), "app.js is missing the Private SaaS Handoff Pack copy action.");
assert(app.includes("Backend foundation"), "Private SaaS Handoff Pack should include the backend foundation signal.");
assert(app.includes("Access plan"), "Private SaaS Handoff Pack should include the access plan signal.");
assert(app.includes("Billing proof"), "Private SaaS Handoff Pack should include the billing proof signal.");
assert(app.includes("Support route"), "Private SaaS Handoff Pack should include the support route signal.");
assert(app.includes("Rollback proof"), "Private SaaS Handoff Pack should include the rollback proof signal.");
assert(app.includes("Pilot pack"), "Private SaaS Handoff Pack should include the pilot pack signal.");
assert(app.includes("Handoff ready"), "Private SaaS Handoff Pack should include the handoff ready decision.");
assert(app.includes("Open private repo"), "Private SaaS Handoff Pack should include the private repo lane.");
assert(app.includes("v752 private saas handoff pack"), "Build Phase is missing the v752 private saas handoff pack track.");
assert(app.includes("Launch Council Decision Room"), "Launch Council Decision Room release label is missing.");
assert(app.includes("function buildCommandLaunchCouncilDecisionRoom"), "app.js is missing the Launch Council Decision Room model.");
assert(app.includes("function renderCommandLaunchCouncilDecisionRoomPreview"), "app.js is missing the Launch Council Decision Room render path.");
assert(app.includes("${renderCommandLaunchCouncilDecisionRoomPreview(model, autopilot)}"), "Command Center is missing the Launch Council Decision Room hidden render path.");
assert(app.includes("copy-command-launch-council-decision-room"), "app.js is missing the Launch Council Decision Room copy action.");
assert(app.includes("Go readiness"), "Launch Council Decision Room should include the go readiness signal.");
assert(app.includes("Staged pilot"), "Launch Council Decision Room should include the staged pilot signal.");
assert(app.includes("Proof repair"), "Launch Council Decision Room should include the proof repair signal.");
assert(app.includes("Commercial hold"), "Launch Council Decision Room should include the commercial hold lane.");
assert(app.includes("Support rollback"), "Launch Council Decision Room should include the support rollback signal.");
assert(app.includes("Approve pilot"), "Launch Council Decision Room should include the approve pilot lane.");
assert(app.includes("No-go today"), "Launch Council Decision Room should include the no-go lane.");
assert(app.includes("v751 launch council decision room"), "Build Phase is missing the v751 launch council decision room track.");
assert(app.includes("Pilot Launch Trust Snapshot"), "Pilot Launch Trust Snapshot release label is missing.");
assert(app.includes("function buildCommandPilotLaunchTrustSnapshot"), "app.js is missing the Pilot Launch Trust Snapshot model.");
assert(app.includes("function renderCommandPilotLaunchTrustSnapshotPreview"), "app.js is missing the Pilot Launch Trust Snapshot render path.");
assert(app.includes("${renderCommandPilotLaunchTrustSnapshotPreview(model, autopilot)}"), "Command Center is missing the Pilot Launch Trust Snapshot hidden render path.");
assert(app.includes("copy-command-pilot-launch-trust-snapshot"), "app.js is missing the Pilot Launch Trust Snapshot copy action.");
assert(app.includes("Decision posture"), "Pilot Launch Trust Snapshot should include the decision posture signal.");
assert(app.includes("Proof confidence"), "Pilot Launch Trust Snapshot should include the proof confidence signal.");
assert(app.includes("Sponsor signal"), "Pilot Launch Trust Snapshot should include the sponsor signal.");
assert(app.includes("Finance signal"), "Pilot Launch Trust Snapshot should include the finance signal.");
assert(app.includes("Support signal"), "Pilot Launch Trust Snapshot should include the support signal.");
assert(app.includes("Rollback signal"), "Pilot Launch Trust Snapshot should include the rollback signal.");
assert(app.includes("Council ask"), "Pilot Launch Trust Snapshot should include the council ask signal.");
assert(app.includes("Board ready"), "Pilot Launch Trust Snapshot should include the board ready lane.");
assert(app.includes("Repair proof"), "Pilot Launch Trust Snapshot should include the repair proof lane.");
assert(app.includes("Commercial wait"), "Pilot Launch Trust Snapshot should include the commercial wait lane.");
assert(app.includes("Support/rollback wait"), "Pilot Launch Trust Snapshot should include the support and rollback wait lane.");
assert(app.includes("v750 pilot launch trust snapshot"), "Build Phase is missing the v750 pilot launch trust snapshot track.");
assert(app.includes("Quiet Launch Proof Ledger"), "Quiet Launch Proof Ledger release label is missing.");
assert(app.includes("function buildCommandQuietLaunchProofLedger"), "app.js is missing the Quiet Launch Proof Ledger model.");
assert(app.includes("function renderCommandQuietLaunchProofLedgerPreview"), "app.js is missing the Quiet Launch Proof Ledger render path.");
assert(app.includes("${renderCommandQuietLaunchProofLedgerPreview(model, autopilot)}"), "Command Center is missing the Quiet Launch Proof Ledger hidden render path.");
assert(app.includes("copy-command-quiet-launch-proof-ledger"), "app.js is missing the Quiet Launch Proof Ledger copy action.");
assert(app.includes("Proof source"), "Quiet Launch Proof Ledger should include the proof source signal.");
assert(app.includes("Sponsor reply"), "Quiet Launch Proof Ledger should include the sponsor reply signal.");
assert(app.includes("Finance receipt"), "Quiet Launch Proof Ledger should include the finance receipt signal.");
assert(app.includes("Support readiness"), "Quiet Launch Proof Ledger should include the support readiness signal.");
assert(app.includes("Rollback evidence"), "Quiet Launch Proof Ledger should include the rollback evidence signal.");
assert(app.includes("Owner review"), "Quiet Launch Proof Ledger should include the owner review signal.");
assert(app.includes("Handoff evidence"), "Quiet Launch Proof Ledger should include the handoff evidence signal.");
assert(app.includes("Publish ledger"), "Quiet Launch Proof Ledger should include the publish ledger lane.");
assert(app.includes("Wait for sponsor"), "Quiet Launch Proof Ledger should include the sponsor wait lane.");
assert(app.includes("Wait for finance"), "Quiet Launch Proof Ledger should include the finance wait lane.");
assert(app.includes("Wait for support"), "Quiet Launch Proof Ledger should include the support wait lane.");
assert(app.includes("Wait for rollback"), "Quiet Launch Proof Ledger should include the rollback wait lane.");
assert(app.includes("Council review"), "Quiet Launch Proof Ledger should include the council review lane.");
assert(app.includes("v749 quiet launch proof ledger"), "Build Phase is missing the v749 quiet launch proof ledger track.");
assert(app.includes("v748 launch trust control board"), "Build Phase is missing the v748 launch trust control board track.");
assert(app.includes("v747 learning receipt audit trail"), "Build Phase is missing the v747 learning receipt audit trail track.");
assert(app.includes("v746 sponsor reply learning receipt"), "Build Phase is missing the v746 sponsor reply learning receipt track.");
assert(app.includes("v745 canary graduation decision room"), "Build Phase is missing the v745 canary graduation decision room track.");
assert(app.includes("v744 tenant learning release receipt"), "Build Phase is missing the v744 tenant learning release receipt track.");
assert(app.includes("v743 sponsor proof reply watch"), "Build Phase is missing the v743 sponsor proof reply watch track.");
assert(app.includes("v742 commercial learning canary watch"), "Build Phase is missing the v742 commercial learning canary watch track.");
assert(app.includes("v741 renewal learning release gate"), "Build Phase is missing the v741 renewal learning release gate track.");
assert(app.includes("v750"), "Build Phase should include v750.");
assert(app.includes("v751"), "Build Phase should include v751.");
assert(app.includes("v752"), "Build Phase should include v752.");
assert(app.includes("v753"), "Build Phase should include v753.");
assert(app.includes("v754"), "Build Phase should include v754.");
assert(app.includes("v755"), "Build Phase should include v755.");
assert(app.includes("v771"), "Build Phase history should include v771.");
assert(app.includes("v772"), "Build Phase history should include v772.");
assert(app.includes("v773"), "Build Phase history should include v773.");
assert(app.includes("v774"), "Build Phase history should include v774.");
assert(app.includes("v775"), "Build Phase history should include v775.");
assert(app.includes("v776 first pilot expansion rollout launch gate"), "Build Phase history should include v776.");
assert(app.includes("v777 first pilot expansion rollout first review room"), "Build Phase history should include v777.");
assert(app.includes("v778 first pilot expansion rollout outcome learning receipt"), "Build Phase history should include v778.");
assert(app.includes("v779 first pilot expansion rollout support watch"), "Build Phase history should include v779.");
assert(app.includes("v780 first pilot expansion rollout sponsor pulse"), "Build Phase history should include v780.");
assert(app.includes("v781 first pilot expansion rollout reuse boundary gate"), "Build Phase history should include v781.");
assert(app.includes("v782 first pilot expansion rollout learning reuse decision"), "Build Phase history should include v782.");
assert(app.includes("v783 first pilot expansion rollout learning passport"), "Build Phase history should include v783.");
assert(app.includes("v784 first pilot expansion rollout reuse activation receipt"), "Build Phase history should include v784.");
assert(app.includes("v785 first pilot expansion rollout reuse outcome monitor"), "Build Phase history should include v785.");
assert(app.includes("v786 first pilot expansion rollout reuse graduation gate"), "Build Phase history should include v786.");
assert(app.includes("v787 first pilot expansion rollout reuse confidence ledger"), "Build Phase history should include v787.");
assert(app.includes("v788 first pilot expansion rollout reuse exception review"), "Build Phase history should include v788.");
assert(app.includes("v789 first pilot expansion rollout reuse learning ledger"), "Build Phase history should include v789.");
assert(app.includes("v790 first pilot expansion rollout reuse council packet"), "Build Phase history should include v790.");
assert(app.includes("v791 first pilot expansion rollout reuse release candidate"), "Build Phase history should include v791.");
assert(app.includes("v792 first pilot expansion rollout reuse launch handoff"), "Build Phase history should include v792.");
assert(app.includes("v793 first pilot expansion rollout reuse launch outcome watch"), "Build Phase history should include v793.");
assert(app.includes("v794 first pilot expansion rollout reuse closeout receipt"), "Build Phase history should include v794.");
assert(app.includes("v795 first pilot expansion rollout reuse market transfer packet"), "Build Phase history should include v795.");
assert(app.includes("v796 first pilot expansion rollout reuse market transfer outcome watch"), "Build Phase history should include v796.");
assert(app.includes("v797 first pilot expansion rollout reuse market learning receipt"), "Build Phase history should include v797.");
assert(app.includes("v798 first pilot expansion rollout reuse market expansion gate"), "Build Phase history should include v798.");
assert(app.includes("v799 first pilot expansion rollout reuse market decision room"), "Build Phase history should include v799.");
assert(app.includes("v800 first pilot expansion rollout reuse market launch passport"), "Build Phase history should include v800.");
assert(app.includes("v801 first pilot expansion rollout reuse market pilot envelope"), "Build Phase history should include v801.");
assert(app.includes("v802 first pilot expansion rollout reuse market pilot readiness receipt"), "Build Phase history should include v802.");
assert(app.includes("v803 first pilot expansion rollout reuse market pilot scope lock"), "Build Phase history should include v803.");
assert(app.includes("v819 first pilot expansion rollout reuse market pilot production backend bridge"), "Build Phase current track should include v819.");
assert(app.includes('["0", "Positioning", "Done"'), "Build Phase roadmap should retain the baseline phase history.");
assert(app.includes("First pilot expansion rollout reuse market pilot first review receipt"), "Build Phase phase list should include v805.");
assert(app.includes("const runwayPhases = PILOT_REUSE_MARKET_RUNWAY_RELEASES.map"), "Build Phase should derive pilot runway phase rows.");
assert(app.includes("v820"), "Build Phase next queue should include v820.");
assert(app.includes("v821"), "Build Phase next queue should include v821.");
assert(app.includes("v822"), "Build Phase next queue should include v822.");
assert(css.includes("command-guidance-reuse-ledger"), "styles.css is missing the Guidance Reuse Ledger shell.");
assert(css.includes("command-guidance-reuse-ledger-grid"), "styles.css is missing the Guidance Reuse Ledger control grid.");
assert(css.includes("command-guidance-reuse-ledger-lanes"), "styles.css is missing the Guidance Reuse Ledger lanes.");
assert(css.includes("command-guidance-reuse-ledger-rows"), "styles.css is missing the Guidance Reuse Ledger rows.");
assert(css.includes("command-guidance-reuse-ledger-receipts"), "styles.css is missing the Guidance Reuse Ledger receipts.");
assert(css.includes("command-pilot-renewal-signal-room"), "styles.css is missing the Pilot Renewal Signal Room shell.");
assert(css.includes("command-pilot-renewal-signal-room-grid"), "styles.css is missing the Pilot Renewal Signal Room control grid.");
assert(css.includes("command-pilot-renewal-signal-room-lanes"), "styles.css is missing the Pilot Renewal Signal Room lanes.");
assert(css.includes("command-pilot-renewal-signal-room-cards"), "styles.css is missing the Pilot Renewal Signal Room cards.");
assert(css.includes("command-pilot-renewal-signal-room-receipts"), "styles.css is missing the Pilot Renewal Signal Room receipts.");
assert(css.includes("command-tenant-sponsor-review-pack"), "styles.css is missing the Tenant Sponsor Review Pack shell.");
assert(css.includes("command-tenant-sponsor-review-pack-grid"), "styles.css is missing the Tenant Sponsor Review Pack control grid.");
assert(css.includes("command-tenant-sponsor-review-pack-lanes"), "styles.css is missing the Tenant Sponsor Review Pack lanes.");
assert(css.includes("command-tenant-sponsor-review-pack-cards"), "styles.css is missing the Tenant Sponsor Review Pack cards.");
assert(css.includes("command-tenant-sponsor-review-pack-receipts"), "styles.css is missing the Tenant Sponsor Review Pack receipts.");
assert(css.includes("command-reuse-outcome-confidence-room"), "styles.css is missing the Reuse Outcome Confidence Room shell.");
assert(css.includes("command-reuse-outcome-confidence-room-grid"), "styles.css is missing the Reuse Outcome Confidence Room control grid.");
assert(css.includes("command-reuse-outcome-confidence-room-lanes"), "styles.css is missing the Reuse Outcome Confidence Room lanes.");
assert(css.includes("command-reuse-outcome-confidence-room-cards"), "styles.css is missing the Reuse Outcome Confidence Room cards.");
assert(css.includes("command-reuse-outcome-confidence-room-receipts"), "styles.css is missing the Reuse Outcome Confidence Room receipts.");
assert(css.includes("command-expansion-scope-decision-desk"), "styles.css is missing the Expansion Scope Decision Desk shell.");
assert(css.includes("command-expansion-scope-decision-desk-grid"), "styles.css is missing the Expansion Scope Decision Desk control grid.");
assert(css.includes("command-expansion-scope-decision-desk-lanes"), "styles.css is missing the Expansion Scope Decision Desk lanes.");
assert(css.includes("command-expansion-scope-decision-desk-cards"), "styles.css is missing the Expansion Scope Decision Desk cards.");
assert(css.includes("command-expansion-scope-decision-desk-receipts"), "styles.css is missing the Expansion Scope Decision Desk receipts.");
assert(css.includes("command-sponsor-expansion-proposal-pack"), "styles.css is missing the Sponsor Expansion Proposal Pack shell.");
assert(css.includes("command-sponsor-expansion-proposal-pack-grid"), "styles.css is missing the Sponsor Expansion Proposal Pack control grid.");
assert(css.includes("command-sponsor-expansion-proposal-pack-lanes"), "styles.css is missing the Sponsor Expansion Proposal Pack lanes.");
assert(css.includes("command-sponsor-expansion-proposal-pack-cards"), "styles.css is missing the Sponsor Expansion Proposal Pack cards.");
assert(css.includes("command-sponsor-expansion-proposal-pack-receipts"), "styles.css is missing the Sponsor Expansion Proposal Pack receipts.");
assert(css.includes("command-reuse-release-decision-gate"), "styles.css is missing the Reuse Release Decision Gate shell.");
assert(css.includes("command-reuse-release-decision-gate-grid"), "styles.css is missing the Reuse Release Decision Gate control grid.");
assert(css.includes("command-reuse-release-decision-gate-lanes"), "styles.css is missing the Reuse Release Decision Gate lanes.");
assert(css.includes("command-reuse-release-decision-gate-cards"), "styles.css is missing the Reuse Release Decision Gate cards.");
assert(css.includes("command-reuse-release-decision-gate-receipts"), "styles.css is missing the Reuse Release Decision Gate receipts.");
assert(css.includes("command-expansion-pilot-operating-plan"), "styles.css is missing the Expansion Pilot Operating Plan shell.");
assert(css.includes("command-expansion-pilot-operating-plan-grid"), "styles.css is missing the Expansion Pilot Operating Plan control grid.");
assert(css.includes("command-expansion-pilot-operating-plan-lanes"), "styles.css is missing the Expansion Pilot Operating Plan lanes.");
assert(css.includes("command-expansion-pilot-operating-plan-cards"), "styles.css is missing the Expansion Pilot Operating Plan cards.");
assert(css.includes("command-expansion-pilot-operating-plan-receipts"), "styles.css is missing the Expansion Pilot Operating Plan receipts.");
assert(css.includes("command-sponsor-decision-receipt-room"), "styles.css is missing the Sponsor Decision Receipt Room shell.");
assert(css.includes("command-sponsor-decision-receipt-room-grid"), "styles.css is missing the Sponsor Decision Receipt Room control grid.");
assert(css.includes("command-sponsor-decision-receipt-room-lanes"), "styles.css is missing the Sponsor Decision Receipt Room lanes.");
assert(css.includes("command-sponsor-decision-receipt-room-cards"), "styles.css is missing the Sponsor Decision Receipt Room cards.");
assert(css.includes("command-sponsor-decision-receipt-room-receipts"), "styles.css is missing the Sponsor Decision Receipt Room receipts.");
assert(css.includes("command-reusable-learning-passport"), "styles.css is missing the Reusable Learning Passport shell.");
assert(css.includes("command-reusable-learning-passport-grid"), "styles.css is missing the Reusable Learning Passport control grid.");
assert(css.includes("command-reusable-learning-passport-lanes"), "styles.css is missing the Reusable Learning Passport lanes.");
assert(css.includes("command-reusable-learning-passport-cards"), "styles.css is missing the Reusable Learning Passport cards.");
assert(css.includes("command-reusable-learning-passport-receipts"), "styles.css is missing the Reusable Learning Passport receipts.");
assert(css.includes("command-expansion-pilot-first-review-room"), "styles.css is missing the Expansion Pilot First Review Room shell.");
assert(css.includes("command-expansion-pilot-first-review-room-grid"), "styles.css is missing the Expansion Pilot First Review Room control grid.");
assert(css.includes("command-expansion-pilot-first-review-room-lanes"), "styles.css is missing the Expansion Pilot First Review Room lanes.");
assert(css.includes("command-expansion-pilot-first-review-room-cards"), "styles.css is missing the Expansion Pilot First Review Room cards.");
assert(css.includes("command-expansion-pilot-first-review-room-receipts"), "styles.css is missing the Expansion Pilot First Review Room receipts.");
assert(css.includes("command-pilot-commercial-activation-ledger"), "styles.css is missing the Pilot Commercial Activation Ledger shell.");
assert(css.includes("command-pilot-commercial-activation-ledger-grid"), "styles.css is missing the Pilot Commercial Activation Ledger control grid.");
assert(css.includes("command-pilot-commercial-activation-ledger-lanes"), "styles.css is missing the Pilot Commercial Activation Ledger lanes.");
assert(css.includes("command-pilot-commercial-activation-ledger-cards"), "styles.css is missing the Pilot Commercial Activation Ledger cards.");
assert(css.includes("command-pilot-commercial-activation-ledger-receipts"), "styles.css is missing the Pilot Commercial Activation Ledger receipts.");
assert(css.includes("command-tenant-passport-activation-gate"), "styles.css is missing the Tenant Passport Activation Gate shell.");
assert(css.includes("command-tenant-passport-activation-gate-grid"), "styles.css is missing the Tenant Passport Activation Gate control grid.");
assert(css.includes("command-tenant-passport-activation-gate-lanes"), "styles.css is missing the Tenant Passport Activation Gate lanes.");
assert(css.includes("command-tenant-passport-activation-gate-cards"), "styles.css is missing the Tenant Passport Activation Gate cards.");
assert(css.includes("command-tenant-passport-activation-gate-receipts"), "styles.css is missing the Tenant Passport Activation Gate receipts.");
assert(css.includes("command-first-expansion-outcome-watch"), "styles.css is missing the First Expansion Outcome Watch shell.");
assert(css.includes("command-first-expansion-outcome-watch-grid"), "styles.css is missing the First Expansion Outcome Watch control grid.");
assert(css.includes("command-first-expansion-outcome-watch-lanes"), "styles.css is missing the First Expansion Outcome Watch lanes.");
assert(css.includes("command-first-expansion-outcome-watch-cards"), "styles.css is missing the First Expansion Outcome Watch cards.");
assert(css.includes("command-first-expansion-outcome-watch-receipts"), "styles.css is missing the First Expansion Outcome Watch receipts.");
assert(css.includes("command-commercial-renewal-signal-room"), "styles.css is missing the Commercial Renewal Signal Room shell.");
assert(css.includes("command-commercial-renewal-signal-room-grid"), "styles.css is missing the Commercial Renewal Signal Room control grid.");
assert(css.includes("command-commercial-renewal-signal-room-lanes"), "styles.css is missing the Commercial Renewal Signal Room lanes.");
assert(css.includes("command-commercial-renewal-signal-room-cards"), "styles.css is missing the Commercial Renewal Signal Room cards.");
assert(css.includes("command-commercial-renewal-signal-room-receipts"), "styles.css is missing the Commercial Renewal Signal Room receipts.");
assert(css.includes("v738 renewal outcome memory room"), "styles.css is missing the v738 renewal outcome memory room block.");
assert(css.includes("command-renewal-outcome-memory-strip"), "styles.css is missing the Renewal Outcome Memory strip.");
assert(css.includes("command-renewal-outcome-memory-room"), "styles.css is missing the Renewal Outcome Memory Room shell.");
assert(css.includes("command-renewal-outcome-memory-room-grid"), "styles.css is missing the Renewal Outcome Memory Room control grid.");
assert(css.includes("command-renewal-outcome-memory-room-lanes"), "styles.css is missing the Renewal Outcome Memory Room lanes.");
assert(css.includes("command-renewal-outcome-memory-room-cards"), "styles.css is missing the Renewal Outcome Memory Room cards.");
assert(css.includes("command-renewal-outcome-memory-room-receipts"), "styles.css is missing the Renewal Outcome Memory Room receipts.");
assert(css.includes("v739 commercial expansion learning release room"), "styles.css is missing the v739 commercial expansion learning release room block.");
assert(css.includes("command-commercial-expansion-learning-release-strip"), "styles.css is missing the Commercial Expansion Learning Release strip.");
assert(css.includes("command-commercial-expansion-learning-release-room"), "styles.css is missing the Commercial Expansion Learning Release Room shell.");
assert(css.includes("command-commercial-expansion-learning-release-room-grid"), "styles.css is missing the Commercial Expansion Learning Release Room control grid.");
assert(css.includes("command-commercial-expansion-learning-release-room-lanes"), "styles.css is missing the Commercial Expansion Learning Release Room lanes.");
assert(css.includes("command-commercial-expansion-learning-release-room-cards"), "styles.css is missing the Commercial Expansion Learning Release Room cards.");
assert(css.includes("command-commercial-expansion-learning-release-room-receipts"), "styles.css is missing the Commercial Expansion Learning Release Room receipts.");
assert(css.includes("v740 sponsor value proof pack"), "styles.css is missing the v740 sponsor value proof pack block.");
assert(css.includes("command-sponsor-value-proof-pack-strip"), "styles.css is missing the Sponsor Value Proof Pack strip.");
assert(css.includes("command-sponsor-value-proof-pack-room"), "styles.css is missing the Sponsor Value Proof Pack shell.");
assert(css.includes("command-sponsor-value-proof-pack-grid"), "styles.css is missing the Sponsor Value Proof Pack control grid.");
assert(css.includes("command-sponsor-value-proof-pack-lanes"), "styles.css is missing the Sponsor Value Proof Pack lanes.");
assert(css.includes("command-sponsor-value-proof-pack-cards"), "styles.css is missing the Sponsor Value Proof Pack cards.");
assert(css.includes("command-sponsor-value-proof-pack-receipts"), "styles.css is missing the Sponsor Value Proof Pack receipts.");
assert(css.includes("v741 renewal learning release gate"), "styles.css is missing the v741 renewal learning release gate block.");
assert(css.includes("command-renewal-learning-release-gate-strip"), "styles.css is missing the Renewal Learning Release Gate strip.");
assert(css.includes("command-renewal-learning-release-gate-room"), "styles.css is missing the Renewal Learning Release Gate shell.");
assert(css.includes("command-renewal-learning-release-gate-grid"), "styles.css is missing the Renewal Learning Release Gate control grid.");
assert(css.includes("command-renewal-learning-release-gate-lanes"), "styles.css is missing the Renewal Learning Release Gate lanes.");
assert(css.includes("command-renewal-learning-release-gate-cards"), "styles.css is missing the Renewal Learning Release Gate cards.");
assert(css.includes("command-renewal-learning-release-gate-receipts"), "styles.css is missing the Renewal Learning Release Gate receipts.");
assert(css.includes("v742 commercial learning canary watch"), "styles.css is missing the v742 commercial learning canary watch block.");
assert(css.includes("command-commercial-learning-canary-watch-strip"), "styles.css is missing the Commercial Learning Canary Watch strip.");
assert(css.includes("command-commercial-learning-canary-watch-room"), "styles.css is missing the Commercial Learning Canary Watch shell.");
assert(css.includes("command-commercial-learning-canary-watch-grid"), "styles.css is missing the Commercial Learning Canary Watch control grid.");
assert(css.includes("command-commercial-learning-canary-watch-lanes"), "styles.css is missing the Commercial Learning Canary Watch lanes.");
assert(css.includes("command-commercial-learning-canary-watch-cards"), "styles.css is missing the Commercial Learning Canary Watch cards.");
assert(css.includes("command-commercial-learning-canary-watch-receipts"), "styles.css is missing the Commercial Learning Canary Watch receipts.");
assert(css.includes("v743 sponsor proof reply watch"), "styles.css is missing the v743 sponsor proof reply watch block.");
assert(css.includes("command-sponsor-proof-reply-watch-strip"), "styles.css is missing the Sponsor Proof Reply Watch strip.");
assert(css.includes("command-sponsor-proof-reply-watch-room"), "styles.css is missing the Sponsor Proof Reply Watch shell.");
assert(css.includes("command-sponsor-proof-reply-watch-grid"), "styles.css is missing the Sponsor Proof Reply Watch control grid.");
assert(css.includes("command-sponsor-proof-reply-watch-lanes"), "styles.css is missing the Sponsor Proof Reply Watch lanes.");
assert(css.includes("command-sponsor-proof-reply-watch-cards"), "styles.css is missing the Sponsor Proof Reply Watch cards.");
assert(css.includes("command-sponsor-proof-reply-watch-receipts"), "styles.css is missing the Sponsor Proof Reply Watch receipts.");
assert(css.includes("v744 tenant learning release receipt"), "styles.css is missing the v744 tenant learning release receipt block.");
assert(css.includes("command-tenant-learning-release-receipt-strip"), "styles.css is missing the Tenant Learning Release Receipt strip.");
assert(css.includes("command-tenant-learning-release-receipt-room"), "styles.css is missing the Tenant Learning Release Receipt shell.");
assert(css.includes("command-tenant-learning-release-receipt-grid"), "styles.css is missing the Tenant Learning Release Receipt control grid.");
assert(css.includes("command-tenant-learning-release-receipt-lanes"), "styles.css is missing the Tenant Learning Release Receipt lanes.");
assert(css.includes("command-tenant-learning-release-receipt-cards"), "styles.css is missing the Tenant Learning Release Receipt cards.");
assert(css.includes("command-tenant-learning-release-receipt-receipts"), "styles.css is missing the Tenant Learning Release Receipt receipts.");
assert(css.includes("v745 canary graduation decision room"), "styles.css is missing the v745 canary graduation decision room block.");
assert(css.includes("command-canary-graduation-decision-room-strip"), "styles.css is missing the Canary Graduation Decision Room strip.");
assert(css.includes("command-canary-graduation-decision-room"), "styles.css is missing the Canary Graduation Decision Room shell.");
assert(css.includes("command-canary-graduation-decision-room-grid"), "styles.css is missing the Canary Graduation Decision Room control grid.");
assert(css.includes("command-canary-graduation-decision-room-lanes"), "styles.css is missing the Canary Graduation Decision Room lanes.");
assert(css.includes("command-canary-graduation-decision-room-cards"), "styles.css is missing the Canary Graduation Decision Room cards.");
assert(css.includes("command-canary-graduation-decision-room-receipts"), "styles.css is missing the Canary Graduation Decision Room receipts.");
assert(css.includes("v746 sponsor reply learning receipt"), "styles.css is missing the v746 sponsor reply learning receipt block.");
assert(css.includes("command-sponsor-reply-learning-receipt-strip"), "styles.css is missing the Sponsor Reply Learning Receipt strip.");
assert(css.includes("command-sponsor-reply-learning-receipt-room"), "styles.css is missing the Sponsor Reply Learning Receipt shell.");
assert(css.includes("command-sponsor-reply-learning-receipt-grid"), "styles.css is missing the Sponsor Reply Learning Receipt control grid.");
assert(css.includes("command-sponsor-reply-learning-receipt-lanes"), "styles.css is missing the Sponsor Reply Learning Receipt lanes.");
assert(css.includes("command-sponsor-reply-learning-receipt-cards"), "styles.css is missing the Sponsor Reply Learning Receipt cards.");
assert(css.includes("command-sponsor-reply-learning-receipt-receipts"), "styles.css is missing the Sponsor Reply Learning Receipt receipts.");
assert(css.includes("v775 first pilot expansion rollout plan receipt"), "styles.css is missing the v775 first pilot expansion rollout plan receipt block.");
assert(css.includes("v800 first pilot expansion rollout reuse market launch passport"), "styles.css is missing the v800 first pilot expansion rollout reuse market launch passport block.");
assert(css.includes("v799 first pilot expansion rollout reuse market decision room"), "styles.css is missing the v799 first pilot expansion rollout reuse market decision room block.");
assert(css.includes("v798 first pilot expansion rollout reuse market expansion gate"), "styles.css is missing the v798 first pilot expansion rollout reuse market expansion gate block.");
assert(css.includes("v797 first pilot expansion rollout reuse market learning receipt"), "styles.css is missing the v797 first pilot expansion rollout reuse market learning receipt block.");
assert(css.includes("v796 first pilot expansion rollout reuse market transfer outcome watch"), "styles.css is missing the v796 first pilot expansion rollout reuse market transfer outcome watch block.");
assert(css.includes("v795 first pilot expansion rollout reuse market transfer packet"), "styles.css is missing the v795 first pilot expansion rollout reuse market transfer packet block.");
assert(css.includes("v794 first pilot expansion rollout reuse closeout receipt"), "styles.css is missing the v794 first pilot expansion rollout reuse closeout receipt block.");
assert(css.includes("v793 first pilot expansion rollout reuse launch outcome watch"), "styles.css is missing the v793 first pilot expansion rollout reuse launch outcome watch block.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-outcome-watch-strip"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Outcome Watch strip.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-outcome-watch"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Outcome Watch shell.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-outcome-watch-grid"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Outcome Watch control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-outcome-watch-lanes"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Outcome Watch lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-outcome-watch-cards"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Outcome Watch cards.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-outcome-watch-receipts"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Outcome Watch receipts.");
assert(css.includes("v792 first pilot expansion rollout reuse launch handoff"), "styles.css is missing the v792 first pilot expansion rollout reuse launch handoff block.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-handoff-strip"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Handoff strip.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-handoff"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Handoff shell.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-handoff-grid"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Handoff control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-handoff-lanes"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Handoff lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-handoff-cards"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Handoff cards.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-launch-handoff-receipts"), "styles.css is missing the First Pilot Expansion Rollout Reuse Launch Handoff receipts.");
assert(css.includes("v791 first pilot expansion rollout reuse release candidate"), "styles.css is missing the v791 first pilot expansion rollout reuse release candidate block.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-release-candidate-strip"), "styles.css is missing the First Pilot Expansion Rollout Reuse Release Candidate strip.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-release-candidate"), "styles.css is missing the First Pilot Expansion Rollout Reuse Release Candidate shell.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-release-candidate-grid"), "styles.css is missing the First Pilot Expansion Rollout Reuse Release Candidate control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-release-candidate-lanes"), "styles.css is missing the First Pilot Expansion Rollout Reuse Release Candidate lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-release-candidate-cards"), "styles.css is missing the First Pilot Expansion Rollout Reuse Release Candidate cards.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-release-candidate-receipts"), "styles.css is missing the First Pilot Expansion Rollout Reuse Release Candidate receipts.");
assert(css.includes("v790 first pilot expansion rollout reuse council packet"), "styles.css is missing the v790 first pilot expansion rollout reuse council packet block.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-council-packet-strip"), "styles.css is missing the First Pilot Expansion Rollout Reuse Council Packet strip.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-council-packet"), "styles.css is missing the First Pilot Expansion Rollout Reuse Council Packet shell.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-council-packet-grid"), "styles.css is missing the First Pilot Expansion Rollout Reuse Council Packet control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-council-packet-lanes"), "styles.css is missing the First Pilot Expansion Rollout Reuse Council Packet lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-council-packet-cards"), "styles.css is missing the First Pilot Expansion Rollout Reuse Council Packet cards.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-council-packet-receipts"), "styles.css is missing the First Pilot Expansion Rollout Reuse Council Packet receipts.");
assert(css.includes("v789 first pilot expansion rollout reuse learning ledger"), "styles.css is missing the v789 first pilot expansion rollout reuse learning ledger block.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-learning-ledger-strip"), "styles.css is missing the First Pilot Expansion Rollout Reuse Learning Ledger strip.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-learning-ledger"), "styles.css is missing the First Pilot Expansion Rollout Reuse Learning Ledger shell.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-learning-ledger-grid"), "styles.css is missing the First Pilot Expansion Rollout Reuse Learning Ledger control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-learning-ledger-lanes"), "styles.css is missing the First Pilot Expansion Rollout Reuse Learning Ledger lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-learning-ledger-cards"), "styles.css is missing the First Pilot Expansion Rollout Reuse Learning Ledger cards.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-learning-ledger-receipts"), "styles.css is missing the First Pilot Expansion Rollout Reuse Learning Ledger receipts.");
assert(css.includes("v788 first pilot expansion rollout reuse exception review"), "styles.css is missing the v788 first pilot expansion rollout reuse exception review block.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-exception-review-strip"), "styles.css is missing the First Pilot Expansion Rollout Reuse Exception Review strip.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-exception-review"), "styles.css is missing the First Pilot Expansion Rollout Reuse Exception Review shell.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-exception-review-grid"), "styles.css is missing the First Pilot Expansion Rollout Reuse Exception Review control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-exception-review-lanes"), "styles.css is missing the First Pilot Expansion Rollout Reuse Exception Review lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-exception-review-cards"), "styles.css is missing the First Pilot Expansion Rollout Reuse Exception Review cards.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-exception-review-receipts"), "styles.css is missing the First Pilot Expansion Rollout Reuse Exception Review receipts.");
assert(css.includes("v787 first pilot expansion rollout reuse confidence ledger"), "styles.css is missing the v787 first pilot expansion rollout reuse confidence ledger block.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-confidence-ledger-strip"), "styles.css is missing the First Pilot Expansion Rollout Reuse Confidence Ledger strip.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-confidence-ledger"), "styles.css is missing the First Pilot Expansion Rollout Reuse Confidence Ledger shell.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-confidence-ledger-grid"), "styles.css is missing the First Pilot Expansion Rollout Reuse Confidence Ledger control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-confidence-ledger-lanes"), "styles.css is missing the First Pilot Expansion Rollout Reuse Confidence Ledger lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-confidence-ledger-cards"), "styles.css is missing the First Pilot Expansion Rollout Reuse Confidence Ledger cards.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-confidence-ledger-receipts"), "styles.css is missing the First Pilot Expansion Rollout Reuse Confidence Ledger receipts.");
assert(css.includes("v786 first pilot expansion rollout reuse graduation gate"), "styles.css is missing the v786 first pilot expansion rollout reuse graduation gate block.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-graduation-gate-strip"), "styles.css is missing the First Pilot Expansion Rollout Reuse Graduation Gate strip.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-graduation-gate"), "styles.css is missing the First Pilot Expansion Rollout Reuse Graduation Gate shell.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-graduation-gate-grid"), "styles.css is missing the First Pilot Expansion Rollout Reuse Graduation Gate control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-graduation-gate-lanes"), "styles.css is missing the First Pilot Expansion Rollout Reuse Graduation Gate lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-graduation-gate-cards"), "styles.css is missing the First Pilot Expansion Rollout Reuse Graduation Gate cards.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-graduation-gate-receipts"), "styles.css is missing the First Pilot Expansion Rollout Reuse Graduation Gate receipts.");
assert(css.includes("v785 first pilot expansion rollout reuse outcome monitor"), "styles.css is missing the v785 first pilot expansion rollout reuse outcome monitor block.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-outcome-monitor-strip"), "styles.css is missing the First Pilot Expansion Rollout Reuse Outcome Monitor strip.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-outcome-monitor"), "styles.css is missing the First Pilot Expansion Rollout Reuse Outcome Monitor shell.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-outcome-monitor-grid"), "styles.css is missing the First Pilot Expansion Rollout Reuse Outcome Monitor control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-outcome-monitor-lanes"), "styles.css is missing the First Pilot Expansion Rollout Reuse Outcome Monitor lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-outcome-monitor-cards"), "styles.css is missing the First Pilot Expansion Rollout Reuse Outcome Monitor cards.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-outcome-monitor-receipts"), "styles.css is missing the First Pilot Expansion Rollout Reuse Outcome Monitor receipts.");
assert(css.includes("v784 first pilot expansion rollout reuse activation receipt"), "styles.css is missing the v784 first pilot expansion rollout reuse activation receipt block.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-activation-receipt-strip"), "styles.css is missing the First Pilot Expansion Rollout Reuse Activation Receipt strip.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-activation-receipt"), "styles.css is missing the First Pilot Expansion Rollout Reuse Activation Receipt shell.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-activation-receipt-grid"), "styles.css is missing the First Pilot Expansion Rollout Reuse Activation Receipt control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-activation-receipt-lanes"), "styles.css is missing the First Pilot Expansion Rollout Reuse Activation Receipt lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-activation-receipt-cards"), "styles.css is missing the First Pilot Expansion Rollout Reuse Activation Receipt cards.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-activation-receipt-receipts"), "styles.css is missing the First Pilot Expansion Rollout Reuse Activation Receipt receipts.");
assert(css.includes("v783 first pilot expansion rollout learning passport"), "styles.css is missing the v783 first pilot expansion rollout learning passport block.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-passport-strip"), "styles.css is missing the First Pilot Expansion Rollout Learning Passport strip.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-passport"), "styles.css is missing the First Pilot Expansion Rollout Learning Passport shell.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-passport-grid"), "styles.css is missing the First Pilot Expansion Rollout Learning Passport control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-passport-lanes"), "styles.css is missing the First Pilot Expansion Rollout Learning Passport lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-passport-cards"), "styles.css is missing the First Pilot Expansion Rollout Learning Passport cards.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-passport-receipts"), "styles.css is missing the First Pilot Expansion Rollout Learning Passport receipts.");
assert(css.includes("v782 first pilot expansion rollout learning reuse decision"), "styles.css is missing the v782 first pilot expansion rollout learning reuse decision block.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-reuse-decision-strip"), "styles.css is missing the First Pilot Expansion Rollout Learning Reuse Decision strip.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-reuse-decision"), "styles.css is missing the First Pilot Expansion Rollout Learning Reuse Decision shell.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-reuse-decision-grid"), "styles.css is missing the First Pilot Expansion Rollout Learning Reuse Decision control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-reuse-decision-lanes"), "styles.css is missing the First Pilot Expansion Rollout Learning Reuse Decision lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-reuse-decision-cards"), "styles.css is missing the First Pilot Expansion Rollout Learning Reuse Decision cards.");
assert(css.includes("command-first-pilot-expansion-rollout-learning-reuse-decision-receipts"), "styles.css is missing the First Pilot Expansion Rollout Learning Reuse Decision receipts.");
assert(css.includes("v781 first pilot expansion rollout reuse boundary gate"), "styles.css is missing the v781 first pilot expansion rollout reuse boundary gate block.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-boundary-gate-strip"), "styles.css is missing the First Pilot Expansion Rollout Reuse Boundary Gate strip.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-boundary-gate"), "styles.css is missing the First Pilot Expansion Rollout Reuse Boundary Gate shell.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-boundary-gate-grid"), "styles.css is missing the First Pilot Expansion Rollout Reuse Boundary Gate control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-boundary-gate-lanes"), "styles.css is missing the First Pilot Expansion Rollout Reuse Boundary Gate lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-boundary-gate-cards"), "styles.css is missing the First Pilot Expansion Rollout Reuse Boundary Gate cards.");
assert(css.includes("command-first-pilot-expansion-rollout-reuse-boundary-gate-receipts"), "styles.css is missing the First Pilot Expansion Rollout Reuse Boundary Gate receipts.");
assert(css.includes("v780 first pilot expansion rollout sponsor pulse"), "styles.css is missing the v780 first pilot expansion rollout sponsor pulse block.");
assert(css.includes("command-first-pilot-expansion-rollout-sponsor-pulse-strip"), "styles.css is missing the First Pilot Expansion Rollout Sponsor Pulse strip.");
assert(css.includes("command-first-pilot-expansion-rollout-sponsor-pulse"), "styles.css is missing the First Pilot Expansion Rollout Sponsor Pulse shell.");
assert(css.includes("command-first-pilot-expansion-rollout-sponsor-pulse-grid"), "styles.css is missing the First Pilot Expansion Rollout Sponsor Pulse control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-sponsor-pulse-lanes"), "styles.css is missing the First Pilot Expansion Rollout Sponsor Pulse lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-sponsor-pulse-cards"), "styles.css is missing the First Pilot Expansion Rollout Sponsor Pulse cards.");
assert(css.includes("command-first-pilot-expansion-rollout-sponsor-pulse-receipts"), "styles.css is missing the First Pilot Expansion Rollout Sponsor Pulse receipts.");
assert(css.includes("v779 first pilot expansion rollout support watch"), "styles.css is missing the v779 first pilot expansion rollout support watch block.");
assert(css.includes("command-first-pilot-expansion-rollout-support-watch-strip"), "styles.css is missing the First Pilot Expansion Rollout Support Watch strip.");
assert(css.includes("command-first-pilot-expansion-rollout-support-watch"), "styles.css is missing the First Pilot Expansion Rollout Support Watch shell.");
assert(css.includes("command-first-pilot-expansion-rollout-support-watch-grid"), "styles.css is missing the First Pilot Expansion Rollout Support Watch control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-support-watch-lanes"), "styles.css is missing the First Pilot Expansion Rollout Support Watch lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-support-watch-cards"), "styles.css is missing the First Pilot Expansion Rollout Support Watch cards.");
assert(css.includes("command-first-pilot-expansion-rollout-support-watch-receipts"), "styles.css is missing the First Pilot Expansion Rollout Support Watch receipts.");
assert(css.includes("v778 first pilot expansion rollout outcome learning receipt"), "styles.css is missing the v778 first pilot expansion rollout outcome learning receipt block.");
assert(css.includes("command-first-pilot-expansion-rollout-outcome-learning-receipt-strip"), "styles.css is missing the First Pilot Expansion Rollout Outcome Learning Receipt strip.");
assert(css.includes("command-first-pilot-expansion-rollout-outcome-learning-receipt"), "styles.css is missing the First Pilot Expansion Rollout Outcome Learning Receipt shell.");
assert(css.includes("command-first-pilot-expansion-rollout-outcome-learning-receipt-grid"), "styles.css is missing the First Pilot Expansion Rollout Outcome Learning Receipt control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-outcome-learning-receipt-lanes"), "styles.css is missing the First Pilot Expansion Rollout Outcome Learning Receipt lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-outcome-learning-receipt-cards"), "styles.css is missing the First Pilot Expansion Rollout Outcome Learning Receipt cards.");
assert(css.includes("command-first-pilot-expansion-rollout-outcome-learning-receipt-receipts"), "styles.css is missing the First Pilot Expansion Rollout Outcome Learning Receipt receipts.");
assert(css.includes("v777 first pilot expansion rollout first review room"), "styles.css is missing the v777 first pilot expansion rollout first review room block.");
assert(css.includes("command-first-pilot-expansion-rollout-first-review-room-strip"), "styles.css is missing the First Pilot Expansion Rollout First Review Room strip.");
assert(css.includes("command-first-pilot-expansion-rollout-first-review-room"), "styles.css is missing the First Pilot Expansion Rollout First Review Room shell.");
assert(css.includes("command-first-pilot-expansion-rollout-first-review-room-grid"), "styles.css is missing the First Pilot Expansion Rollout First Review Room control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-first-review-room-lanes"), "styles.css is missing the First Pilot Expansion Rollout First Review Room lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-first-review-room-cards"), "styles.css is missing the First Pilot Expansion Rollout First Review Room cards.");
assert(css.includes("command-first-pilot-expansion-rollout-first-review-room-receipts"), "styles.css is missing the First Pilot Expansion Rollout First Review Room receipts.");
assert(css.includes("command-first-pilot-expansion-rollout-launch-gate-strip"), "styles.css is missing the First Pilot Expansion Rollout Launch Gate strip.");
assert(css.includes("command-first-pilot-expansion-rollout-launch-gate-room"), "styles.css is missing the First Pilot Expansion Rollout Launch Gate shell.");
assert(css.includes("command-first-pilot-expansion-rollout-launch-gate-grid"), "styles.css is missing the First Pilot Expansion Rollout Launch Gate control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-launch-gate-lanes"), "styles.css is missing the First Pilot Expansion Rollout Launch Gate lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-launch-gate-cards"), "styles.css is missing the First Pilot Expansion Rollout Launch Gate cards.");
assert(css.includes("command-first-pilot-expansion-rollout-launch-gate-receipts"), "styles.css is missing the First Pilot Expansion Rollout Launch Gate receipts.");
assert(css.includes("command-first-pilot-expansion-rollout-plan-receipt-strip"), "styles.css is missing the First Pilot Expansion Rollout Plan Receipt strip.");
assert(css.includes("command-first-pilot-expansion-rollout-plan-receipt-room"), "styles.css is missing the First Pilot Expansion Rollout Plan Receipt shell.");
assert(css.includes("command-first-pilot-expansion-rollout-plan-receipt-grid"), "styles.css is missing the First Pilot Expansion Rollout Plan Receipt control grid.");
assert(css.includes("command-first-pilot-expansion-rollout-plan-receipt-lanes"), "styles.css is missing the First Pilot Expansion Rollout Plan Receipt lanes.");
assert(css.includes("command-first-pilot-expansion-rollout-plan-receipt-cards"), "styles.css is missing the First Pilot Expansion Rollout Plan Receipt cards.");
assert(css.includes("command-first-pilot-expansion-rollout-plan-receipt-receipts"), "styles.css is missing the First Pilot Expansion Rollout Plan Receipt receipts.");
assert(css.includes("v774 first pilot expansion renewal decision receipt"), "styles.css is missing the v774 first pilot expansion renewal decision receipt block.");
assert(css.includes("command-first-pilot-expansion-renewal-decision-receipt-strip"), "styles.css is missing the First Pilot Expansion Renewal Decision Receipt strip.");
assert(css.includes("command-first-pilot-expansion-renewal-decision-receipt-room"), "styles.css is missing the First Pilot Expansion Renewal Decision Receipt shell.");
assert(css.includes("command-first-pilot-expansion-renewal-decision-receipt-grid"), "styles.css is missing the First Pilot Expansion Renewal Decision Receipt control grid.");
assert(css.includes("command-first-pilot-expansion-renewal-decision-receipt-lanes"), "styles.css is missing the First Pilot Expansion Renewal Decision Receipt lanes.");
assert(css.includes("command-first-pilot-expansion-renewal-decision-receipt-cards"), "styles.css is missing the First Pilot Expansion Renewal Decision Receipt cards.");
assert(css.includes("command-first-pilot-expansion-renewal-decision-receipt-receipts"), "styles.css is missing the First Pilot Expansion Renewal Decision Receipt receipts.");
assert(css.includes("v773 first pilot expansion renewal readiness room"), "styles.css is missing the v773 first pilot expansion renewal readiness room block.");
assert(css.includes("command-first-pilot-expansion-renewal-readiness-room-strip"), "styles.css is missing the First Pilot Expansion Renewal Readiness Room strip.");
assert(css.includes("command-first-pilot-expansion-renewal-readiness-room-room"), "styles.css is missing the First Pilot Expansion Renewal Readiness Room shell.");
assert(css.includes("command-first-pilot-expansion-renewal-readiness-room-grid"), "styles.css is missing the First Pilot Expansion Renewal Readiness Room control grid.");
assert(css.includes("command-first-pilot-expansion-renewal-readiness-room-lanes"), "styles.css is missing the First Pilot Expansion Renewal Readiness Room lanes.");
assert(css.includes("command-first-pilot-expansion-renewal-readiness-room-cards"), "styles.css is missing the First Pilot Expansion Renewal Readiness Room cards.");
assert(css.includes("command-first-pilot-expansion-renewal-readiness-room-receipts"), "styles.css is missing the First Pilot Expansion Renewal Readiness Room receipts.");
assert(css.includes("v772 first pilot expansion renewal proof bridge"), "styles.css is missing the v772 first pilot expansion renewal proof bridge block.");
assert(css.includes("command-first-pilot-expansion-renewal-proof-bridge-strip"), "styles.css is missing the First Pilot Expansion Renewal Proof Bridge strip.");
assert(css.includes("command-first-pilot-expansion-renewal-proof-bridge-room"), "styles.css is missing the First Pilot Expansion Renewal Proof Bridge shell.");
assert(css.includes("command-first-pilot-expansion-renewal-proof-bridge-grid"), "styles.css is missing the First Pilot Expansion Renewal Proof Bridge control grid.");
assert(css.includes("command-first-pilot-expansion-renewal-proof-bridge-lanes"), "styles.css is missing the First Pilot Expansion Renewal Proof Bridge lanes.");
assert(css.includes("command-first-pilot-expansion-renewal-proof-bridge-cards"), "styles.css is missing the First Pilot Expansion Renewal Proof Bridge cards.");
assert(css.includes("command-first-pilot-expansion-renewal-proof-bridge-receipts"), "styles.css is missing the First Pilot Expansion Renewal Proof Bridge receipts.");
assert(css.includes("v771 first pilot expansion sponsor outcome receipt"), "styles.css is missing the v771 first pilot expansion sponsor outcome receipt block.");
assert(css.includes("command-first-pilot-expansion-sponsor-outcome-receipt-strip"), "styles.css is missing the First Pilot Expansion Sponsor Outcome Receipt strip.");
assert(css.includes("command-first-pilot-expansion-sponsor-outcome-receipt-room"), "styles.css is missing the First Pilot Expansion Sponsor Outcome Receipt shell.");
assert(css.includes("command-first-pilot-expansion-sponsor-outcome-receipt-grid"), "styles.css is missing the First Pilot Expansion Sponsor Outcome Receipt control grid.");
assert(css.includes("command-first-pilot-expansion-sponsor-outcome-receipt-lanes"), "styles.css is missing the First Pilot Expansion Sponsor Outcome Receipt lanes.");
assert(css.includes("command-first-pilot-expansion-sponsor-outcome-receipt-cards"), "styles.css is missing the First Pilot Expansion Sponsor Outcome Receipt cards.");
assert(css.includes("command-first-pilot-expansion-sponsor-outcome-receipt-receipts"), "styles.css is missing the First Pilot Expansion Sponsor Outcome Receipt receipts.");
assert(css.includes("v770 first pilot expansion learning release gate"), "styles.css is missing the v770 first pilot expansion learning release gate block.");
assert(css.includes("command-first-pilot-expansion-learning-release-gate-strip"), "styles.css is missing the First Pilot Expansion Learning Release Gate strip.");
assert(css.includes("command-first-pilot-expansion-learning-release-gate-room"), "styles.css is missing the First Pilot Expansion Learning Release Gate shell.");
assert(css.includes("command-first-pilot-expansion-learning-release-gate-grid"), "styles.css is missing the First Pilot Expansion Learning Release Gate control grid.");
assert(css.includes("command-first-pilot-expansion-learning-release-gate-lanes"), "styles.css is missing the First Pilot Expansion Learning Release Gate lanes.");
assert(css.includes("command-first-pilot-expansion-learning-release-gate-cards"), "styles.css is missing the First Pilot Expansion Learning Release Gate cards.");
assert(css.includes("command-first-pilot-expansion-learning-release-gate-receipts"), "styles.css is missing the First Pilot Expansion Learning Release Gate receipts.");assert(css.includes("v769 first pilot expansion outcome brief"), "styles.css is missing the v769 first pilot expansion outcome brief block.");
assert(css.includes("command-first-pilot-expansion-outcome-brief-strip"), "styles.css is missing the First Pilot Expansion Outcome Brief strip.");
assert(css.includes("command-first-pilot-expansion-outcome-brief-room"), "styles.css is missing the First Pilot Expansion Outcome Brief shell.");
assert(css.includes("command-first-pilot-expansion-outcome-brief-grid"), "styles.css is missing the First Pilot Expansion Outcome Brief control grid.");
assert(css.includes("command-first-pilot-expansion-outcome-brief-lanes"), "styles.css is missing the First Pilot Expansion Outcome Brief lanes.");
assert(css.includes("command-first-pilot-expansion-outcome-brief-cards"), "styles.css is missing the First Pilot Expansion Outcome Brief cards.");
assert(css.includes("command-first-pilot-expansion-outcome-brief-receipts"), "styles.css is missing the First Pilot Expansion Outcome Brief receipts.");assert(css.includes("v768 first pilot sponsor decision watch"), "styles.css is missing the v768 first pilot sponsor decision watch block.");
assert(css.includes("command-first-pilot-sponsor-decision-watch-strip"), "styles.css is missing the First Pilot Sponsor Decision Watch strip.");
assert(css.includes("command-first-pilot-sponsor-decision-watch-room"), "styles.css is missing the First Pilot Sponsor Decision Watch shell.");
assert(css.includes("command-first-pilot-sponsor-decision-watch-grid"), "styles.css is missing the First Pilot Sponsor Decision Watch control grid.");
assert(css.includes("command-first-pilot-sponsor-decision-watch-lanes"), "styles.css is missing the First Pilot Sponsor Decision Watch lanes.");
assert(css.includes("command-first-pilot-sponsor-decision-watch-cards"), "styles.css is missing the First Pilot Sponsor Decision Watch cards.");
assert(css.includes("command-first-pilot-sponsor-decision-watch-receipts"), "styles.css is missing the First Pilot Sponsor Decision Watch receipts.");
assert(css.includes("v767 first pilot expansion pilot launch pack"), "styles.css is missing the v767 first pilot expansion pilot launch pack block.");
assert(css.includes("command-first-pilot-expansion-pilot-launch-pack-strip"), "styles.css is missing the First Pilot Expansion Pilot Launch Pack strip.");
assert(css.includes("command-first-pilot-expansion-pilot-launch-pack-room"), "styles.css is missing the First Pilot Expansion Pilot Launch Pack shell.");
assert(css.includes("command-first-pilot-expansion-pilot-launch-pack-grid"), "styles.css is missing the First Pilot Expansion Pilot Launch Pack control grid.");
assert(css.includes("command-first-pilot-expansion-pilot-launch-pack-lanes"), "styles.css is missing the First Pilot Expansion Pilot Launch Pack lanes.");
assert(css.includes("command-first-pilot-expansion-pilot-launch-pack-cards"), "styles.css is missing the First Pilot Expansion Pilot Launch Pack cards.");
assert(css.includes("command-first-pilot-expansion-pilot-launch-pack-receipts"), "styles.css is missing the First Pilot Expansion Pilot Launch Pack receipts.");
assert(css.includes("v766 first pilot expansion scope receipt"), "styles.css is missing the v766 first pilot expansion scope receipt block.");
assert(css.includes("command-first-pilot-expansion-scope-receipt-strip"), "styles.css is missing the First Pilot Expansion Scope Receipt strip.");
assert(css.includes("command-first-pilot-expansion-scope-receipt-room"), "styles.css is missing the First Pilot Expansion Scope Receipt shell.");
assert(css.includes("command-first-pilot-expansion-scope-receipt-grid"), "styles.css is missing the First Pilot Expansion Scope Receipt control grid.");
assert(css.includes("command-first-pilot-expansion-scope-receipt-lanes"), "styles.css is missing the First Pilot Expansion Scope Receipt lanes.");
assert(css.includes("command-first-pilot-expansion-scope-receipt-cards"), "styles.css is missing the First Pilot Expansion Scope Receipt cards.");
assert(css.includes("command-first-pilot-expansion-scope-receipt-receipts"), "styles.css is missing the First Pilot Expansion Scope Receipt receipts.");
assert(css.includes("v765 first pilot renewal proof pack"), "styles.css is missing the v765 first pilot renewal proof pack block.");
assert(css.includes("command-first-pilot-renewal-proof-pack-strip"), "styles.css is missing the First Pilot Renewal Proof Pack strip.");
assert(css.includes("command-first-pilot-renewal-proof-pack-room"), "styles.css is missing the First Pilot Renewal Proof Pack shell.");
assert(css.includes("command-first-pilot-renewal-proof-pack-grid"), "styles.css is missing the First Pilot Renewal Proof Pack control grid.");
assert(css.includes("command-first-pilot-renewal-proof-pack-lanes"), "styles.css is missing the First Pilot Renewal Proof Pack lanes.");
assert(css.includes("command-first-pilot-renewal-proof-pack-cards"), "styles.css is missing the First Pilot Renewal Proof Pack cards.");
assert(css.includes("command-first-pilot-renewal-proof-pack-receipts"), "styles.css is missing the First Pilot Renewal Proof Pack receipts.");
assert(css.includes("v764 first pilot expansion safety gate"), "styles.css is missing the v764 first pilot expansion safety gate block.");
assert(css.includes("command-first-pilot-expansion-safety-gate-strip"), "styles.css is missing the First Pilot Expansion Safety Gate strip.");
assert(css.includes("command-first-pilot-expansion-safety-gate-room"), "styles.css is missing the First Pilot Expansion Safety Gate shell.");
assert(css.includes("command-first-pilot-expansion-safety-gate-grid"), "styles.css is missing the First Pilot Expansion Safety Gate control grid.");
assert(css.includes("command-first-pilot-expansion-safety-gate-lanes"), "styles.css is missing the First Pilot Expansion Safety Gate lanes.");
assert(css.includes("command-first-pilot-expansion-safety-gate-cards"), "styles.css is missing the First Pilot Expansion Safety Gate cards.");
assert(css.includes("command-first-pilot-expansion-safety-gate-receipts"), "styles.css is missing the First Pilot Expansion Safety Gate receipts.");
assert(css.includes("v763 first pilot sponsor renewal bridge"), "styles.css is missing the v763 first pilot sponsor renewal bridge block.");
assert(css.includes("command-first-pilot-sponsor-renewal-bridge-strip"), "styles.css is missing the First Pilot Sponsor Renewal Bridge strip.");
assert(css.includes("command-first-pilot-sponsor-renewal-bridge-room"), "styles.css is missing the First Pilot Sponsor Renewal Bridge shell.");
assert(css.includes("command-first-pilot-sponsor-renewal-bridge-grid"), "styles.css is missing the First Pilot Sponsor Renewal Bridge control grid.");
assert(css.includes("command-first-pilot-sponsor-renewal-bridge-lanes"), "styles.css is missing the First Pilot Sponsor Renewal Bridge lanes.");
assert(css.includes("command-first-pilot-sponsor-renewal-bridge-cards"), "styles.css is missing the First Pilot Sponsor Renewal Bridge cards.");
assert(css.includes("command-first-pilot-sponsor-renewal-bridge-receipts"), "styles.css is missing the First Pilot Sponsor Renewal Bridge receipts.");
assert(css.includes("v762 first pilot renewal signal thread"), "styles.css is missing the v762 first pilot renewal signal thread block.");
assert(css.includes("command-first-pilot-renewal-signal-thread-strip"), "styles.css is missing the First Pilot Renewal Signal Thread strip.");
assert(css.includes("command-first-pilot-renewal-signal-thread-room"), "styles.css is missing the First Pilot Renewal Signal Thread shell.");
assert(css.includes("command-first-pilot-renewal-signal-thread-grid"), "styles.css is missing the First Pilot Renewal Signal Thread control grid.");
assert(css.includes("command-first-pilot-renewal-signal-thread-lanes"), "styles.css is missing the First Pilot Renewal Signal Thread lanes.");
assert(css.includes("command-first-pilot-renewal-signal-thread-cards"), "styles.css is missing the First Pilot Renewal Signal Thread cards.");
assert(css.includes("command-first-pilot-renewal-signal-thread-receipts"), "styles.css is missing the First Pilot Renewal Signal Thread receipts.");
assert(css.includes("v761 first pilot learning release gate"), "styles.css is missing the v761 first pilot learning release gate block.");
assert(css.includes("command-first-pilot-learning-release-gate-strip"), "styles.css is missing the First Pilot Learning Release Gate strip.");
assert(css.includes("command-first-pilot-learning-release-gate-room"), "styles.css is missing the First Pilot Learning Release Gate shell.");
assert(css.includes("command-first-pilot-learning-release-gate-grid"), "styles.css is missing the First Pilot Learning Release Gate control grid.");
assert(css.includes("command-first-pilot-learning-release-gate-lanes"), "styles.css is missing the First Pilot Learning Release Gate lanes.");
assert(css.includes("command-first-pilot-learning-release-gate-cards"), "styles.css is missing the First Pilot Learning Release Gate cards.");
assert(css.includes("command-first-pilot-learning-release-gate-receipts"), "styles.css is missing the First Pilot Learning Release Gate receipts.");
assert(css.includes("v760 first pilot sponsor decision receipt"), "styles.css is missing the v760 first pilot sponsor decision receipt block.");
assert(css.includes("command-first-pilot-sponsor-decision-receipt-strip"), "styles.css is missing the First Pilot Sponsor Decision Receipt strip.");
assert(css.includes("command-first-pilot-sponsor-decision-receipt-room"), "styles.css is missing the First Pilot Sponsor Decision Receipt shell.");
assert(css.includes("command-first-pilot-sponsor-decision-receipt-grid"), "styles.css is missing the First Pilot Sponsor Decision Receipt control grid.");
assert(css.includes("command-first-pilot-sponsor-decision-receipt-lanes"), "styles.css is missing the First Pilot Sponsor Decision Receipt lanes.");
assert(css.includes("command-first-pilot-sponsor-decision-receipt-cards"), "styles.css is missing the First Pilot Sponsor Decision Receipt cards.");
assert(css.includes("command-first-pilot-sponsor-decision-receipt-receipts"), "styles.css is missing the First Pilot Sponsor Decision Receipt receipts.");
assert(css.includes("v759 first pilot outcome watch room"), "styles.css is missing the v759 first pilot outcome watch room block.");
assert(css.includes("command-first-pilot-outcome-watch-room-strip"), "styles.css is missing the First Pilot Outcome Watch Room strip.");
assert(css.includes("command-first-pilot-outcome-watch-room-room"), "styles.css is missing the First Pilot Outcome Watch Room shell.");
assert(css.includes("command-first-pilot-outcome-watch-room-grid"), "styles.css is missing the First Pilot Outcome Watch Room control grid.");
assert(css.includes("command-first-pilot-outcome-watch-room-lanes"), "styles.css is missing the First Pilot Outcome Watch Room lanes.");
assert(css.includes("command-first-pilot-outcome-watch-room-cards"), "styles.css is missing the First Pilot Outcome Watch Room cards.");
assert(css.includes("command-first-pilot-outcome-watch-room-receipts"), "styles.css is missing the First Pilot Outcome Watch Room receipts.");
assert(css.includes("v758 first pilot learning memory seed"), "styles.css is missing the v758 first pilot learning memory seed block.");
assert(css.includes("command-first-pilot-learning-memory-seed-strip"), "styles.css is missing the First Pilot Learning Memory Seed strip.");
assert(css.includes("command-first-pilot-learning-memory-seed-room"), "styles.css is missing the First Pilot Learning Memory Seed shell.");
assert(css.includes("command-first-pilot-learning-memory-seed-grid"), "styles.css is missing the First Pilot Learning Memory Seed control grid.");
assert(css.includes("command-first-pilot-learning-memory-seed-lanes"), "styles.css is missing the First Pilot Learning Memory Seed lanes.");
assert(css.includes("command-first-pilot-learning-memory-seed-cards"), "styles.css is missing the First Pilot Learning Memory Seed cards.");
assert(css.includes("command-first-pilot-learning-memory-seed-receipts"), "styles.css is missing the First Pilot Learning Memory Seed receipts.");
assert(css.includes("v757 first pilot sponsor readout pack"), "styles.css is missing the v757 first pilot sponsor readout pack block.");
assert(css.includes("command-first-pilot-sponsor-readout-pack-strip"), "styles.css is missing the First Pilot Sponsor Readout Pack strip.");
assert(css.includes("command-first-pilot-sponsor-readout-pack-room"), "styles.css is missing the First Pilot Sponsor Readout Pack shell.");
assert(css.includes("command-first-pilot-sponsor-readout-pack-grid"), "styles.css is missing the First Pilot Sponsor Readout Pack control grid.");
assert(css.includes("command-first-pilot-sponsor-readout-pack-lanes"), "styles.css is missing the First Pilot Sponsor Readout Pack lanes.");
assert(css.includes("command-first-pilot-sponsor-readout-pack-cards"), "styles.css is missing the First Pilot Sponsor Readout Pack cards.");
assert(css.includes("command-first-pilot-sponsor-readout-pack-receipts"), "styles.css is missing the First Pilot Sponsor Readout Pack receipts.");
assert(css.includes("v756 pilot launch day control room"), "styles.css is missing the v756 pilot launch day control room block.");
assert(css.includes("command-pilot-launch-day-control-room-strip"), "styles.css is missing the Pilot Launch Day Control Room strip.");
assert(css.includes("command-pilot-launch-day-control-room-room"), "styles.css is missing the Pilot Launch Day Control Room shell.");
assert(css.includes("command-pilot-launch-day-control-room-grid"), "styles.css is missing the Pilot Launch Day Control Room control grid.");
assert(css.includes("command-pilot-launch-day-control-room-lanes"), "styles.css is missing the Pilot Launch Day Control Room lanes.");
assert(css.includes("command-pilot-launch-day-control-room-cards"), "styles.css is missing the Pilot Launch Day Control Room cards.");
assert(css.includes("command-pilot-launch-day-control-room-receipts"), "styles.css is missing the Pilot Launch Day Control Room receipts.");
assert(css.includes("v755 first pilot launch evidence locker"), "styles.css is missing the v755 first pilot launch evidence locker block.");
assert(css.includes("command-first-pilot-launch-evidence-locker-strip"), "styles.css is missing the First Pilot Launch Evidence Locker strip.");
assert(css.includes("command-first-pilot-launch-evidence-locker-room"), "styles.css is missing the First Pilot Launch Evidence Locker shell.");
assert(css.includes("command-first-pilot-launch-evidence-locker-grid"), "styles.css is missing the First Pilot Launch Evidence Locker control grid.");
assert(css.includes("command-first-pilot-launch-evidence-locker-lanes"), "styles.css is missing the First Pilot Launch Evidence Locker lanes.");
assert(css.includes("command-first-pilot-launch-evidence-locker-cards"), "styles.css is missing the First Pilot Launch Evidence Locker cards.");
assert(css.includes("command-first-pilot-launch-evidence-locker-receipts"), "styles.css is missing the First Pilot Launch Evidence Locker receipts.");
assert(css.includes("v754 first pilot launch rehearsal"), "styles.css is missing the v754 first pilot launch rehearsal block.");
assert(css.includes("command-first-pilot-launch-rehearsal-strip"), "styles.css is missing the First Pilot Launch Rehearsal strip.");
assert(css.includes("command-first-pilot-launch-rehearsal-room"), "styles.css is missing the First Pilot Launch Rehearsal shell.");
assert(css.includes("command-first-pilot-launch-rehearsal-grid"), "styles.css is missing the First Pilot Launch Rehearsal control grid.");
assert(css.includes("command-first-pilot-launch-rehearsal-lanes"), "styles.css is missing the First Pilot Launch Rehearsal lanes.");
assert(css.includes("command-first-pilot-launch-rehearsal-cards"), "styles.css is missing the First Pilot Launch Rehearsal cards.");
assert(css.includes("command-first-pilot-launch-rehearsal-receipts"), "styles.css is missing the First Pilot Launch Rehearsal receipts.");
assert(css.includes("v753 pilot readiness board pack"), "styles.css is missing the v753 pilot readiness board pack block.");
assert(css.includes("command-pilot-readiness-board-pack-strip"), "styles.css is missing the Pilot Readiness Board Pack strip.");
assert(css.includes("command-pilot-readiness-board-pack-room"), "styles.css is missing the Pilot Readiness Board Pack shell.");
assert(css.includes("command-pilot-readiness-board-pack-grid"), "styles.css is missing the Pilot Readiness Board Pack control grid.");
assert(css.includes("command-pilot-readiness-board-pack-lanes"), "styles.css is missing the Pilot Readiness Board Pack lanes.");
assert(css.includes("command-pilot-readiness-board-pack-cards"), "styles.css is missing the Pilot Readiness Board Pack cards.");
assert(css.includes("command-pilot-readiness-board-pack-receipts"), "styles.css is missing the Pilot Readiness Board Pack receipts.");
assert(css.includes("v752 private saas handoff pack"), "styles.css is missing the v752 private saas handoff pack block.");
assert(css.includes("command-private-saas-handoff-pack-strip"), "styles.css is missing the Private SaaS Handoff Pack strip.");
assert(css.includes("command-private-saas-handoff-pack-room"), "styles.css is missing the Private SaaS Handoff Pack shell.");
assert(css.includes("command-private-saas-handoff-pack-grid"), "styles.css is missing the Private SaaS Handoff Pack control grid.");
assert(css.includes("command-private-saas-handoff-pack-lanes"), "styles.css is missing the Private SaaS Handoff Pack lanes.");
assert(css.includes("command-private-saas-handoff-pack-cards"), "styles.css is missing the Private SaaS Handoff Pack cards.");
assert(css.includes("command-private-saas-handoff-pack-receipts"), "styles.css is missing the Private SaaS Handoff Pack receipts.");
assert(css.includes("v751 launch council decision room"), "styles.css is missing the v751 launch council decision room block.");
assert(css.includes("command-launch-council-decision-room-strip"), "styles.css is missing the Launch Council Decision Room strip.");
assert(css.includes("command-launch-council-decision-room-room"), "styles.css is missing the Launch Council Decision Room shell.");
assert(css.includes("command-launch-council-decision-room-grid"), "styles.css is missing the Launch Council Decision Room control grid.");
assert(css.includes("command-launch-council-decision-room-lanes"), "styles.css is missing the Launch Council Decision Room lanes.");
assert(css.includes("command-launch-council-decision-room-cards"), "styles.css is missing the Launch Council Decision Room cards.");
assert(css.includes("command-launch-council-decision-room-receipts"), "styles.css is missing the Launch Council Decision Room receipts.");
assert(css.includes("v750 pilot launch trust snapshot"), "styles.css is missing the v750 pilot launch trust snapshot block.");
assert(css.includes("command-pilot-launch-trust-snapshot-strip"), "styles.css is missing the Pilot Launch Trust Snapshot strip.");
assert(css.includes("command-pilot-launch-trust-snapshot-room"), "styles.css is missing the Pilot Launch Trust Snapshot shell.");
assert(css.includes("command-pilot-launch-trust-snapshot-grid"), "styles.css is missing the Pilot Launch Trust Snapshot control grid.");
assert(css.includes("command-pilot-launch-trust-snapshot-lanes"), "styles.css is missing the Pilot Launch Trust Snapshot lanes.");
assert(css.includes("command-pilot-launch-trust-snapshot-cards"), "styles.css is missing the Pilot Launch Trust Snapshot cards.");
assert(css.includes("command-pilot-launch-trust-snapshot-receipts"), "styles.css is missing the Pilot Launch Trust Snapshot receipts.");
assert(css.includes("v749 quiet launch proof ledger"), "styles.css is missing the v749 quiet launch proof ledger block.");
assert(css.includes("command-quiet-launch-proof-ledger-strip"), "styles.css is missing the Quiet Launch Proof Ledger strip.");
assert(css.includes("command-quiet-launch-proof-ledger-room"), "styles.css is missing the Quiet Launch Proof Ledger shell.");
assert(css.includes("command-quiet-launch-proof-ledger-grid"), "styles.css is missing the Quiet Launch Proof Ledger control grid.");
assert(css.includes("command-quiet-launch-proof-ledger-lanes"), "styles.css is missing the Quiet Launch Proof Ledger lanes.");
assert(css.includes("command-quiet-launch-proof-ledger-cards"), "styles.css is missing the Quiet Launch Proof Ledger cards.");
assert(css.includes("command-quiet-launch-proof-ledger-receipts"), "styles.css is missing the Quiet Launch Proof Ledger receipts.");
assert(css.includes("v748 launch trust control board"), "styles.css is missing the v748 launch trust control board block.");
assert(css.includes("command-launch-trust-control-board-strip"), "styles.css is missing the Launch Trust Control Board strip.");
assert(css.includes("command-launch-trust-control-board-room"), "styles.css is missing the Launch Trust Control Board shell.");
assert(css.includes("command-launch-trust-control-board-grid"), "styles.css is missing the Launch Trust Control Board control grid.");
assert(css.includes("command-launch-trust-control-board-lanes"), "styles.css is missing the Launch Trust Control Board lanes.");
assert(css.includes("command-launch-trust-control-board-cards"), "styles.css is missing the Launch Trust Control Board cards.");
assert(css.includes("command-launch-trust-control-board-receipts"), "styles.css is missing the Launch Trust Control Board receipts.");
assert(css.includes("v747 learning receipt audit trail"), "styles.css is missing the v747 learning receipt audit trail block.");
assert(css.includes("command-learning-receipt-audit-trail-strip"), "styles.css is missing the Learning Receipt Audit Trail strip.");
assert(css.includes("command-learning-receipt-audit-trail-room"), "styles.css is missing the Learning Receipt Audit Trail shell.");
assert(css.includes("command-learning-receipt-audit-trail-grid"), "styles.css is missing the Learning Receipt Audit Trail control grid.");
assert(css.includes("command-learning-receipt-audit-trail-lanes"), "styles.css is missing the Learning Receipt Audit Trail lanes.");
assert(css.includes("command-learning-receipt-audit-trail-rows"), "styles.css is missing the Learning Receipt Audit Trail rows.");
assert(css.includes("command-learning-receipt-audit-trail-cards"), "styles.css is missing the Learning Receipt Audit Trail cards.");
assert(css.includes("command-learning-receipt-audit-trail-receipts"), "styles.css is missing the Learning Receipt Audit Trail receipts.");
assert(css.includes("v735 side rail workspace shell"), "styles.css is missing the v735 side rail release block.");
assert(css.includes(".side-rail"), "styles.css is missing the side rail shell.");
assert(css.includes(".side-rail-brand"), "styles.css is missing the side rail brand block.");
assert(css.includes(".side-rail-link"), "styles.css is missing the side rail navigation links.");
assert(css.includes(".workspace-frame"), "styles.css is missing the workspace frame.");
assert(css.includes(".shell-rail-right"), "styles.css is missing the right-side rail layout.");
assert(css.includes(".topbar-current"), "styles.css is missing the topbar current view block.");
assert(css.includes(".rail-side-toggle"), "styles.css is missing the side rail toggle button.");
assert(css.includes("v737 calm navigation flow"), "styles.css is missing the v737 calm navigation flow block.");
assert(css.includes(".side-rail-focus"), "styles.css is missing the side rail focus panel styles.");
assert(css.includes(".calm-nav-path"), "styles.css is missing the calm navigation path styles.");
assert(css.includes(".calm-nav-step"), "styles.css is missing the calm navigation step styles.");
assert(css.includes("v736 side rail click stability hotfix"), "styles.css is missing the v736 side rail click stability hotfix block.");
assert(css.includes(".command-intelligence-archive-light"), "styles.css is missing the lightweight command archive styles.");
assert(css.includes(".command-release-rail-light"), "styles.css is missing the lightweight command release rail styles.");
assert(css.includes(".command-learning-network-index"), "styles.css is missing the lightweight learning network index styles.");
assert(app.includes("buildCommandOutcomeMemorySeed"), "app.js is missing the Outcome Memory Seed model.");
assert(app.includes("buildCommandLearningApprovalLane"), "app.js is missing the Learning Approval Lane model.");
assert(app.includes("buildCommandLearningReleaseReceipt"), "app.js is missing the Learning Release Receipt model.");
assert(app.includes("buildCommandLearningReviewCue"), "app.js is missing the Learning Review Cue model.");
assert(app.includes("buildCommandEvidenceConfidenceLens"), "app.js is missing the Evidence Confidence Lens model.");
assert(app.includes("buildCommandConfidenceHistoryRibbon"), "app.js is missing the Confidence History Ribbon model.");
assert(app.includes("buildCommandObservationOutcomeSlot"), "app.js is missing the Observation Outcome Slot model.");
assert(app.includes("buildCommandOutcomeProofAttachmentCue"), "app.js is missing the Outcome Proof Attachment Cue model.");
assert(app.includes("buildCommandProofReviewDecisionGate"), "app.js is missing the Proof Review Decision Gate model.");
assert(app.includes("buildCommandLearningReuseReadinessLock"), "app.js is missing the Learning Reuse Readiness Lock model.");
assert(app.includes("buildCommandLocalGuidanceInfluencePreview"), "app.js is missing the Local Guidance Influence Preview model.");
assert(app.includes("buildCommandLocalInfluenceFeedbackPulse"), "app.js is missing the Local Influence Feedback Pulse model.");
assert(app.includes("buildCommandLocalGuidanceActivationGate"), "app.js is missing the Local Guidance Activation Gate model.");
assert(app.includes("buildCommandLocalGuidanceCanaryMonitor"), "app.js is missing the Local Guidance Canary Monitor model.");
assert(app.includes("buildCommandLocalCanaryGraduationGate"), "app.js is missing the Local Canary Graduation Gate model.");
assert(app.includes("buildCommandLearningLedger"), "app.js is missing the Learning Ledger model.");
assert(app.includes("buildCommandLearningSafetyReceipt"), "app.js is missing the Learning Safety Receipt model.");
assert(app.includes("buildCommandGlobalLearningPassport"), "app.js is missing the Global Learning Passport model.");
assert(app.includes("buildCommandMarketFitGate"), "app.js is missing the Market Fit Gate model.");
assert(app.includes("buildCommandCountryLaunchReceipt"), "app.js is missing the Country Launch Receipt model.");
assert(app.includes("buildCommandSecondCountryExpansionGate"), "app.js is missing the Second Country Expansion Gate model.");
assert(app.includes("buildCommandCountryTransferDeltaMap"), "app.js is missing the Country Transfer Delta Map model.");
assert(app.includes("buildCommandTransferReadinessScore"), "app.js is missing the Transfer Readiness Score model.");
assert(app.includes("buildCommandTransferActionPacket"), "app.js is missing the Transfer Action Packet model.");
assert(app.includes("buildCommandTransferLaunchReceipt"), "app.js is missing the Transfer Launch Receipt model.");
assert(app.includes("buildCommandTransferOutcomeMonitor"), "app.js is missing the Transfer Outcome Monitor model.");
assert(app.includes("buildCommandTransferLearningTrustGate"), "app.js is missing the Transfer Learning Trust Gate model.");
assert(app.includes("buildCommandTenantLearningPolicyStudio"), "app.js is missing the Tenant Learning Policy Studio model.");
assert(app.includes("buildCommandTenantPolicyImpactPreview"), "app.js is missing the Tenant Policy Impact Preview model.");
assert(app.includes("buildCommandTenantOutcomeLearningLoop"), "app.js is missing the Tenant Outcome Learning Loop model.");
assert(app.includes("buildCommandTenantReinforcementRewardGate"), "app.js is missing the Tenant Reinforcement Reward Gate model.");
assert(app.includes("buildCommandTenantReinforcementCanaryPlan"), "app.js is missing the Tenant Reinforcement Canary Plan model.");
assert(app.includes("buildCommandTenantReinforcementCanaryWatch"), "app.js is missing the Tenant Reinforcement Canary Watch model.");
assert(app.includes("buildCommandTenantReinforcementGraduationGate"), "app.js is missing the Tenant Reinforcement Graduation Gate model.");
assert(app.includes("buildCommandTenantReinforcementReusePassport"), "app.js is missing the Tenant Reinforcement Reuse Passport model.");
assert(app.includes("buildCommandTenantReinforcementReuseFitPreview"), "app.js is missing the Tenant Reinforcement Reuse Fit Preview model.");
assert(app.includes("buildCommandTenantReinforcementReuseActivationReceipt"), "app.js is missing the Tenant Reinforcement Reuse Activation Receipt model.");
assert(app.includes("buildCommandGuidanceFlightDeck"), "app.js is missing the Guidance Flight Deck model.");
assert(app.includes("buildCommandGuidanceFlightRecorder"), "app.js is missing the Guidance Flight Recorder model.");
assert(app.includes("buildCommandGuidanceReviewRadar"), "app.js is missing the Guidance Review Radar model.");
assert(app.includes("buildCommandGuidanceDecisionBrief"), "app.js is missing the Guidance Decision Brief model.");
assert(app.includes("buildCommandGuidanceCommitmentReceipt"), "app.js is missing the Guidance Commitment Receipt model.");
assert(app.includes("buildCommandGuidanceOutcomeWatch"), "app.js is missing the Guidance Outcome Watch model.");
assert(app.includes("buildCommandGuidanceLearningCapture"), "app.js is missing the Guidance Learning Capture model.");
assert(app.includes("buildCommandGuidanceReleaseQueue"), "app.js is missing the Guidance Release Queue model.");
assert(app.includes("buildCommandGuidanceCouncilIntake"), "app.js is missing the Guidance Council Intake model.");
assert(app.includes("buildCommandGuidanceCouncilDecisionGate"), "app.js is missing the Guidance Council Decision Gate model.");
assert(app.includes("buildCommandGuidanceLicenseReceipt"), "app.js is missing the Guidance License Receipt model.");
assert(app.includes("buildCommandGuidanceLicenseExpiryWatch"), "app.js is missing the License Expiry Watch model.");
assert(app.includes("buildCommandGuidanceConsentRenewalLane"), "app.js is missing the Consent Renewal Lane model.");
assert(app.includes("buildCommandGuidanceReceiptOutcomeReview"), "app.js is missing the Receipt Outcome Review model.");
assert(app.includes("buildCommandGuidanceLicenseRetirementReceipt"), "app.js is missing the License Retirement Receipt model.");
assert(app.includes("buildCommandGuidanceRenewalAuditPack"), "app.js is missing the Renewal Audit Pack model.");
assert(app.includes("buildCommandGuidanceOutcomeRenewalLedger"), "app.js is missing the Outcome Renewal Ledger model.");
assert(app.includes("buildCommandGuidanceRetirementAppealLane"), "app.js is missing the Retirement Appeal Lane model.");
assert(app.includes("buildCommandGuidanceAuditSignoffTrail"), "app.js is missing the Audit Signoff Trail model.");
assert(app.includes("buildCommandGuidanceLedgerTrendWatch"), "app.js is missing the Ledger Trend Watch model.");
assert(app.includes("buildCommandGuidanceAppealDecisionReceipt"), "app.js is missing the Appeal Decision Receipt model.");
assert(app.includes("buildCommandGuidanceSignoffOutcomeReceipt"), "app.js is missing the Signoff Outcome Receipt model.");
assert(app.includes("buildCommandGuidanceTrendOutcomeReceipt"), "app.js is missing the Trend Outcome Receipt model.");
assert(app.includes("buildCommandGuidanceAppealDecisionOutcomeWatch"), "app.js is missing the Appeal Decision Outcome Watch model.");
assert(app.includes("buildCommandGuidanceSignoffLearningLoop"), "app.js is missing the Signoff Learning Loop model.");
assert(app.includes("buildCommandGuidanceTrendLearningLoop"), "app.js is missing the Trend Learning Loop model.");
assert(app.includes("buildCommandGuidanceAppealLearningLoop"), "app.js is missing the Appeal Learning Loop model.");
assert(app.includes("buildCommandMemoryLearningChain"), "app.js is missing the Command Memory Learning Chain helper.");
assert(app.includes('action === "copy-command-seed"'), "app.js is missing the Outcome Memory Seed copy action.");
assert(app.includes('action === "set-command-learning-approval"'), "app.js is missing the Learning Approval Lane decision action.");
assert(app.includes('action === "copy-command-learning-approval"'), "app.js is missing the Learning Approval Lane copy action.");
assert(app.includes('action === "copy-command-learning-release"'), "app.js is missing the Learning Release Receipt copy action.");
assert(app.includes('action === "copy-command-learning-review"'), "app.js is missing the Learning Review Cue copy action.");
assert(app.includes('action === "copy-command-evidence-confidence"'), "app.js is missing the Evidence Confidence Lens copy action.");
assert(app.includes('action === "copy-command-confidence-history"'), "app.js is missing the Confidence History Ribbon copy action.");
assert(app.includes('action === "set-command-observation-outcome"'), "app.js is missing the Observation Outcome Slot decision action.");
assert(app.includes('action === "copy-command-observation-outcome"'), "app.js is missing the Observation Outcome Slot copy action.");
assert(app.includes('action === "set-command-outcome-proof-cue"'), "app.js is missing the Outcome Proof Attachment Cue status action.");
assert(app.includes('action === "copy-command-outcome-proof"'), "app.js is missing the Outcome Proof Attachment Cue copy action.");
assert(app.includes('action === "set-command-proof-review-gate"'), "app.js is missing the Proof Review Decision Gate decision action.");
assert(app.includes('action === "copy-command-proof-review"'), "app.js is missing the Proof Review Decision Gate copy action.");
assert(app.includes('action === "set-command-reuse-readiness-lock"'), "app.js is missing the Learning Reuse Readiness Lock decision action.");
assert(app.includes('action === "copy-command-reuse-lock"'), "app.js is missing the Learning Reuse Readiness Lock copy action.");
assert(app.includes('action === "set-command-guidance-influence-preview"'), "app.js is missing the Local Guidance Influence Preview decision action.");
assert(app.includes('action === "copy-command-influence-preview"'), "app.js is missing the Local Guidance Influence Preview copy action.");
assert(app.includes('action === "set-command-influence-feedback-pulse"'), "app.js is missing the Local Influence Feedback Pulse decision action.");
assert(app.includes('action === "copy-command-influence-feedback"'), "app.js is missing the Local Influence Feedback Pulse copy action.");
assert(app.includes('action === "set-command-guidance-activation-gate"'), "app.js is missing the Local Guidance Activation Gate decision action.");
assert(app.includes('action === "copy-command-guidance-activation"'), "app.js is missing the Local Guidance Activation Gate copy action.");
assert(app.includes('action === "set-command-guidance-canary-monitor"'), "app.js is missing the Local Guidance Canary Monitor decision action.");
assert(app.includes('action === "copy-command-guidance-canary"'), "app.js is missing the Local Guidance Canary Monitor copy action.");
assert(app.includes('action === "set-command-canary-graduation-gate"'), "app.js is missing the Local Canary Graduation Gate decision action.");
assert(app.includes('action === "copy-command-canary-graduation"'), "app.js is missing the Local Canary Graduation Gate copy action.");
assert(app.includes('action === "set-command-learning-ledger"'), "app.js is missing the Learning Ledger decision action.");
assert(app.includes('action === "copy-command-learning-ledger"'), "app.js is missing the Learning Ledger copy action.");
assert(app.includes('action === "set-command-learning-safety-receipt"'), "app.js is missing the Learning Safety Receipt decision action.");
assert(app.includes('action === "copy-command-learning-safety"'), "app.js is missing the Learning Safety Receipt copy action.");
assert(app.includes('action === "set-command-global-learning-passport"'), "app.js is missing the Global Learning Passport decision action.");
assert(app.includes('action === "copy-command-global-passport"'), "app.js is missing the Global Learning Passport copy action.");
assert(app.includes('action === "set-command-market-fit-gate"'), "app.js is missing the Market Fit Gate decision action.");
assert(app.includes('action === "copy-command-market-fit"'), "app.js is missing the Market Fit Gate copy action.");
assert(app.includes('action === "set-command-country-launch-receipt"'), "app.js is missing the Country Launch Receipt decision action.");
assert(app.includes('action === "copy-command-country-launch"'), "app.js is missing the Country Launch Receipt copy action.");
assert(app.includes('action === "set-command-second-country-expansion-gate"'), "app.js is missing the Second Country Expansion Gate decision action.");
assert(app.includes('action === "copy-command-second-country"'), "app.js is missing the Second Country Expansion Gate copy action.");
assert(app.includes('action === "set-command-transfer-delta-map"'), "app.js is missing the Country Transfer Delta Map decision action.");
assert(app.includes('action === "copy-command-transfer-delta"'), "app.js is missing the Country Transfer Delta Map copy action.");
assert(app.includes('action === "set-command-transfer-readiness-score"'), "app.js is missing the Transfer Readiness Score decision action.");
assert(app.includes('action === "copy-command-transfer-readiness"'), "app.js is missing the Transfer Readiness Score copy action.");
assert(app.includes('action === "set-command-transfer-action-packet"'), "app.js is missing the Transfer Action Packet decision action.");
assert(app.includes('action === "copy-command-transfer-action"'), "app.js is missing the Transfer Action Packet copy action.");
assert(app.includes('action === "set-command-transfer-launch-receipt"'), "app.js is missing the Transfer Launch Receipt decision action.");
assert(app.includes('action === "copy-command-transfer-launch"'), "app.js is missing the Transfer Launch Receipt copy action.");
assert(app.includes('action === "set-command-transfer-outcome-monitor"'), "app.js is missing the Transfer Outcome Monitor decision action.");
assert(app.includes('action === "copy-command-transfer-outcome"'), "app.js is missing the Transfer Outcome Monitor copy action.");
assert(app.includes('action === "set-command-transfer-learning-trust"'), "app.js is missing the Transfer Learning Trust Gate decision action.");
assert(app.includes('action === "copy-command-transfer-trust"'), "app.js is missing the Transfer Learning Trust Gate copy action.");
assert(app.includes('action === "set-command-tenant-learning-policy"'), "app.js is missing the Tenant Learning Policy Studio decision action.");
assert(app.includes('action === "copy-command-tenant-policy"'), "app.js is missing the Tenant Learning Policy Studio copy action.");
assert(app.includes('action === "set-command-tenant-policy-impact"'), "app.js is missing the Tenant Policy Impact Preview decision action.");
assert(app.includes('action === "copy-command-tenant-impact"'), "app.js is missing the Tenant Policy Impact Preview copy action.");
assert(app.includes('action === "set-command-tenant-outcome-loop"'), "app.js is missing the Tenant Outcome Learning Loop decision action.");
assert(app.includes('action === "copy-command-tenant-outcome-loop"'), "app.js is missing the Tenant Outcome Learning Loop copy action.");
assert(app.includes('action === "set-command-tenant-reward-gate"'), "app.js is missing the Tenant Reinforcement Reward Gate decision action.");
assert(app.includes('action === "copy-command-tenant-reward-gate"'), "app.js is missing the Tenant Reinforcement Reward Gate copy action.");
assert(app.includes('action === "set-command-tenant-canary-plan"'), "app.js is missing the Tenant Reinforcement Canary Plan decision action.");
assert(app.includes('action === "copy-command-tenant-canary-plan"'), "app.js is missing the Tenant Reinforcement Canary Plan copy action.");
assert(app.includes('action === "set-command-tenant-canary-watch"'), "app.js is missing the Tenant Reinforcement Canary Watch decision action.");
assert(app.includes('action === "copy-command-tenant-canary-watch"'), "app.js is missing the Tenant Reinforcement Canary Watch copy action.");
assert(app.includes('action === "set-command-tenant-graduation-gate"'), "app.js is missing the Tenant Reinforcement Graduation Gate decision action.");
assert(app.includes('action === "copy-command-tenant-graduation-gate"'), "app.js is missing the Tenant Reinforcement Graduation Gate copy action.");
assert(app.includes('action === "set-command-tenant-reuse-passport"'), "app.js is missing the Tenant Reinforcement Reuse Passport decision action.");
assert(app.includes('action === "copy-command-tenant-reuse-passport"'), "app.js is missing the Tenant Reinforcement Reuse Passport copy action.");
assert(app.includes('action === "set-command-tenant-reuse-fit-preview"'), "app.js is missing the Tenant Reinforcement Reuse Fit Preview decision action.");
assert(app.includes('action === "copy-command-tenant-reuse-fit"'), "app.js is missing the Tenant Reinforcement Reuse Fit Preview copy action.");
assert(app.includes('action === "set-command-tenant-reuse-activation"'), "app.js is missing the Tenant Reinforcement Reuse Activation Receipt decision action.");
assert(app.includes('action === "copy-command-tenant-reuse-activation"'), "app.js is missing the Tenant Reinforcement Reuse Activation Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-flight-deck"'), "app.js is missing the Guidance Flight Deck copy action.");
assert(app.includes('action === "copy-command-guidance-flight-recorder"'), "app.js is missing the Guidance Flight Recorder copy action.");
assert(app.includes('action === "copy-command-guidance-review-radar"'), "app.js is missing the Guidance Review Radar copy action.");
assert(app.includes('action === "copy-command-guidance-decision-brief"'), "app.js is missing the Guidance Decision Brief copy action.");
assert(app.includes('action === "copy-command-guidance-commitment-receipt"'), "app.js is missing the Guidance Commitment Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-outcome-watch"'), "app.js is missing the Guidance Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-learning-capture"'), "app.js is missing the Guidance Learning Capture copy action.");
assert(app.includes('action === "copy-command-guidance-release-queue"'), "app.js is missing the Guidance Release Queue copy action.");
assert(app.includes('action === "copy-command-guidance-council-intake"'), "app.js is missing the Guidance Council Intake copy action.");
assert(app.includes('action === "copy-command-guidance-council-decision"'), "app.js is missing the Guidance Council Decision Gate copy action.");
assert(app.includes('action === "copy-command-guidance-license-receipt"'), "app.js is missing the Guidance License Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-expiry-watch"'), "app.js is missing the License Expiry Watch copy action.");
assert(app.includes('action === "copy-command-guidance-consent-renewal"'), "app.js is missing the Consent Renewal Lane copy action.");
assert(app.includes('action === "copy-command-guidance-outcome-review"'), "app.js is missing the Receipt Outcome Review copy action.");
assert(app.includes('action === "copy-command-guidance-retirement-receipt"'), "app.js is missing the License Retirement Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-renewal-audit"'), "app.js is missing the Renewal Audit Pack copy action.");
assert(app.includes('action === "copy-command-guidance-renewal-ledger"'), "app.js is missing the Outcome Renewal Ledger copy action.");
assert(app.includes('action === "copy-command-guidance-appeal-lane"'), "app.js is missing the Retirement Appeal Lane copy action.");
assert(app.includes('action === "copy-command-guidance-signoff-trail"'), "app.js is missing the Audit Signoff Trail copy action.");
assert(app.includes('action === "copy-command-guidance-ledger-trend"'), "app.js is missing the Ledger Trend Watch copy action.");
assert(app.includes('action === "copy-command-guidance-appeal-decision"'), "app.js is missing the Appeal Decision Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-signoff-outcome"'), "app.js is missing the Signoff Outcome Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-trend-outcome"'), "app.js is missing the Trend Outcome Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-appeal-watch"'), "app.js is missing the Appeal Decision Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-signoff-loop"'), "app.js is missing the Signoff Learning Loop copy action.");
assert(app.includes('action === "copy-command-guidance-trend-loop"'), "app.js is missing the Trend Learning Loop copy action.");
assert(app.includes('action === "copy-command-guidance-appeal-loop"'), "app.js is missing the Appeal Learning Loop copy action.");
assert(app.includes('action === "copy-command-guidance-signoff-governance"'), "app.js is missing the Signoff Loop Governance copy action.");
assert(app.includes('action === "copy-command-guidance-trend-governance"'), "app.js is missing the Trend Loop Governance copy action.");
assert(app.includes('action === "copy-command-guidance-appeal-governance"'), "app.js is missing the Appeal Loop Governance copy action.");
assert(app.includes('action === "copy-command-guidance-release-receipt"'), "app.js is missing the Governance Release Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-outcome-monitor"'), "app.js is missing the Governance Outcome Monitor copy action.");
assert(app.includes('action === "copy-command-guidance-rollback-lane"'), "app.js is missing the Governance Rollback Lane copy action.");
assert(app.includes('action === "copy-command-guidance-release-archive"'), "app.js is missing the Governance Release Archive copy action.");
assert(app.includes('action === "copy-command-guidance-proof-repair-queue"'), "app.js is missing the Governance Proof Repair Queue copy action.");
assert(app.includes('action === "copy-command-guidance-calm-closeout"'), "app.js is missing the Governance Calm Closeout copy action.");
assert(app.includes('action === "copy-command-guidance-audit-export"'), "app.js is missing the Governance Audit Export copy action.");
assert(app.includes('action === "copy-command-guidance-proof-sla"'), "app.js is missing the Governance Proof SLA copy action.");
assert(app.includes('action === "copy-command-guidance-launch-evidence-packet"'), "app.js is missing the Governance Launch Evidence Packet copy action.");
assert(app.includes('action === "copy-command-guidance-reviewer-console"'), "app.js is missing the Governance Reviewer Console copy action.");
assert(app.includes('action === "copy-command-guidance-launch-gate-score"'), "app.js is missing the Governance Launch Gate Score copy action.");
assert(app.includes('action === "copy-command-guidance-pilot-handoff-board"'), "app.js is missing the Governance Pilot Handoff Board copy action.");
assert(app.includes('action === "copy-command-guidance-launch-rehearsal-room"'), "app.js is missing the Governance Launch Rehearsal Room copy action.");
assert(app.includes('action === "copy-command-guidance-first-pilot-readiness-room"'), "app.js is missing the Governance First Pilot Readiness Room copy action.");
assert(app.includes('action === "copy-command-guidance-pilot-acceptance-receipt"'), "app.js is missing the Governance Pilot Acceptance Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-launch-proof-board"'), "app.js is missing the Governance Launch Proof Board copy action.");
assert(app.includes('action === "copy-command-guidance-first-pilot-operating-rhythm"'), "app.js is missing the Governance First Pilot Operating Rhythm copy action.");
assert(app.includes('action === "copy-command-guidance-pilot-sponsor-update"'), "app.js is missing the Governance Pilot Sponsor Update copy action.");
assert(app.includes('action === "copy-command-guidance-launch-support-desk"'), "app.js is missing the Governance Launch Support Desk copy action.");
assert(app.includes('action === "copy-command-guidance-pilot-outcome-ledger"'), "app.js is missing the Governance Pilot Outcome Ledger copy action.");
assert(app.includes('action === "copy-command-guidance-sponsor-decision-receipt"'), "app.js is missing the Governance Sponsor Decision Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-pilot-support-closeout"'), "app.js is missing the Governance Pilot Support Closeout copy action.");
assert(app.includes('action === "copy-command-guidance-pilot-learning-release"'), "app.js is missing the Governance Pilot Learning Release copy action.");
assert(app.includes('action === "copy-command-guidance-sponsor-expansion-gate"'), "app.js is missing the Governance Sponsor Expansion Gate copy action.");
assert(app.includes('action === "copy-command-guidance-launch-expansion-receipt"'), "app.js is missing the Governance Launch Expansion Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-scaled-rollout-board"'), "app.js is missing the Governance Scaled Rollout Board copy action.");
assert(app.includes('action === "copy-command-guidance-expansion-support-desk"'), "app.js is missing the Governance Expansion Support Desk copy action.");
assert(app.includes('action === "copy-command-guidance-scaled-rollout-proof-board"'), "app.js is missing the Governance Scaled Rollout Proof Board copy action.");
assert(app.includes('action === "copy-command-guidance-rollout-sponsor-update"'), "app.js is missing the Governance Rollout Sponsor Update copy action.");
assert(app.includes('action === "copy-command-guidance-rollout-outcome-ledger"'), "app.js is missing the Governance Rollout Outcome Ledger copy action.");
assert(app.includes('action === "copy-command-guidance-rollout-learning-receipt"'), "app.js is missing the Governance Rollout Learning Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-rollout-sponsor-decision-receipt"'), "app.js is missing the Governance Rollout Sponsor Decision Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-rollout-reuse-gate"'), "app.js is missing the Governance Rollout Reuse Gate copy action.");
assert(app.includes('action === "copy-command-guidance-rollout-learning-review-room"'), "app.js is missing the Governance Rollout Learning Review Room copy action.");
assert(app.includes('action === "copy-command-guidance-rollout-decision-audit-pack"'), "app.js is missing the Governance Rollout Decision Audit Pack copy action.");
assert(app.includes('action === "copy-command-guidance-rollout-reuse-activation-receipt"'), "app.js is missing the Governance Rollout Reuse Activation Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-rollout-activation-outcome-watch"'), "app.js is missing the Governance Rollout Activation Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-rollout-audit-closeout-receipt"'), "app.js is missing the Governance Rollout Audit Closeout Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-rollout-launch-readiness-seal"'), "app.js is missing the Governance Rollout Launch Readiness Seal copy action.");
assert(app.includes('action === "copy-command-guidance-first-pilot-proof-bridge"'), "app.js is missing the Governance First Pilot Proof Bridge copy action.");
assert(app.includes('action === "copy-command-guidance-first-pilot-command-room"'), "app.js is missing the Governance First Pilot Command Room copy action.");
assert(app.includes('action === "copy-command-guidance-first-pilot-outcome-watch"'), "app.js is missing the Governance First Pilot Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-first-pilot-support-receipt"'), "app.js is missing the Governance First Pilot Support Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-first-pilot-learning-room"'), "app.js is missing the Governance First Pilot Learning Room copy action.");
assert(app.includes('action === "copy-command-guidance-first-pilot-expansion-decision"'), "app.js is missing the Governance First Pilot Expansion Decision copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-readiness"'), "app.js is missing the Governance Second Pilot Readiness copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-launch-room"'), "app.js is missing the Governance Second Pilot Launch Room copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-outcome-watch"'), "app.js is missing the Governance Second Pilot Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-support-receipt"'), "app.js is missing the Governance Second Pilot Support Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-learning-room"'), "app.js is missing the Governance Second Pilot Learning Room copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-gate"'), "app.js is missing the Governance Second Pilot Expansion Gate copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-decision-audit-pack"'), "app.js is missing the Governance Second Pilot Decision Audit Pack copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-reuse-activation"'), "app.js is missing the Governance Second Pilot Reuse Activation copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-activation-outcome-watch"'), "app.js is missing the Governance Second Pilot Activation Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-audit-closeout-receipt"'), "app.js is missing the Governance Second Pilot Audit Closeout Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-launch-readiness-seal"'), "app.js is missing the Governance Second Pilot Launch Readiness Seal copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-support-readiness-closeout"'), "app.js is missing the Governance Second Pilot Support Readiness Closeout copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-launch-handoff-pack"'), "app.js is missing the Governance Second Pilot Launch Handoff Pack copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-first-review-bridge"'), "app.js is missing the Governance Second Pilot First Review Bridge copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-first-review-outcome-watch"'), "app.js is missing the Governance Second Pilot First Review Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-review-learning-receipt"'), "app.js is missing the Governance Second Pilot Review Learning Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-decision-receipt"'), "app.js is missing the Governance Second Pilot Expansion Decision Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-readiness-room"'), "app.js is missing the Governance Second Pilot Expansion Readiness Room copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-launch-handoff"'), "app.js is missing the Governance Second Pilot Expansion Launch Handoff copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-outcome-watch"'), "app.js is missing the Governance Second Pilot Expansion Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-learning-handoff"'), "app.js is missing the Governance Second Pilot Expansion Learning Handoff copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-support-receipt"'), "app.js is missing the Governance Second Pilot Expansion Support Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-gate"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Gate copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-decision-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Decision Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-release-room"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Release Room copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-outcome-watch"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-learning-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Learning Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-market-readiness-gate"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Readiness Gate copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-launch-readiness-ledger"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch-Readiness Ledger copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-expansion-council"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Expansion Council copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-market-launch-room"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Launch Room copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-buyer-launch-pack"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Buyer Launch Pack copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-council-minutes"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Council Minutes copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-handoff-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Handoff Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-buyer-response-watch"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Buyer Response Watch copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-minutes-approval-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Minutes Approval Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-handoff-outcome-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Handoff Outcome Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-market-response-learning-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Response Learning Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-approval-outcome-monitor"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Approval Outcome Monitor copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-approval-closeout-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Approval Closeout Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-next-market-action-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Next-Market Action Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-market-learning-reuse-gate"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Learning Reuse Gate copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-closeout-archive"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Closeout Archive copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-next-market-outcome-watch"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Next-Market Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-market-reuse-activation-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Reuse Activation Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-archive-retrieval-drill"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Archive Retrieval Drill copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-outcome-evidence-pack"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Outcome Evidence Pack copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-activation-rollback-drill"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Activation Rollback Drill copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-retrieval-evidence-handoff"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Retrieval Evidence Handoff copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-management-receiver-rehearsal"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Management Receiver Rehearsal copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-rollback-outcome-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Rollback Outcome Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-handoff-response-watch"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Handoff Response Watch copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-receiver-acceptance-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Receiver Acceptance Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-rollback-learning-reuse-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Rollback Learning Reuse Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-response-repair-queue"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Response Repair Queue copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-acceptance-repair-desk"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Acceptance Repair Desk copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-reuse-approval-lane"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Reuse Approval Lane copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-launch-acceptance-recovery-board"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Acceptance Recovery Board copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-market-handoff-acceptance-passport"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Handoff Acceptance Passport copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-acceptance-release-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-acceptance-release-audit-room"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Audit Room copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-handoff-reuse-outcome-watch"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Handoff Reuse Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-release-decision-brief"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Release Decision Brief copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-audit-outcome-release-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Audit Outcome Release Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-next-market-release-loop"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Next-Market Release Loop copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-decision-archive"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Decision Archive copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-receipt-learning-loop"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Receipt Learning Loop copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-market-proof-handoff"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Market Proof Handoff copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-archive-review-room"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Archive Review Room copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-learning-console"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Learning Console copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-sponsor-launch-gate"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Sponsor Launch Gate copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-release-council"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Release Council copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-publication-seal"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Publication Seal copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-launch-minutes"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Minutes copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-launch-outcome-watch"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Outcome Watch copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-launch-learning-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Learning Receipt copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-launch-closeout-archive"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Closeout Archive copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-launch-reuse-gate"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Launch Reuse Gate copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-launch-learning-release-gate"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Learning Release Gate copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-launch-retrieval-drill"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Retrieval Drill copy action.");
assert(app.includes('action === "copy-command-guidance-second-pilot-expansion-wider-launch-launch-reuse-receipt"'), "app.js is missing the Governance Second Pilot Expansion Wider Launch Reuse Receipt copy action.");
assert(app.includes('action === "copy-command-ten-build-release-train"'), "app.js is missing the Ten-Build Release Train copy action.");
assert(app.includes("document.addEventListener(\"submit\""), "app.js is missing form event handling.");
assert(app.includes("window.addEventListener(\"hashchange\""), "app.js is missing route synchronization.");

const pilotCloseStart = app.indexOf("function renderCommandPilotClosePacket");
const pilotCloseEnd = app.indexOf("function renderCommandPilotLaunchBoard", pilotCloseStart);
const pilotCloseBlock = pilotCloseStart >= 0 && pilotCloseEnd > pilotCloseStart ? app.slice(pilotCloseStart, pilotCloseEnd) : "";
assert(
  pilotCloseBlock.includes("const roi = pitch.roiPack || {};"),
  "Pilot Close Packet is missing its ROI pack runtime guard.",
);

const commandCopyStart = app.indexOf('if (action === "copy-command-brief")');
const commandCopyEnd = app.indexOf('if (action === "copy-command-seed")', commandCopyStart);
const commandCopyBlock = commandCopyStart >= 0 && commandCopyEnd > commandCopyStart ? app.slice(commandCopyStart, commandCopyEnd) : "";
assert(
  commandCopyBlock.includes("seed: buildCommandOutcomeMemorySeed"),
  "Copy Command Brief should persist an Outcome Memory Seed.",
);
assert(
  commandCopyBlock.includes("approval: null"),
  "Copy Command Brief should reset the Learning Approval Lane for a new seed.",
);
assert(
  commandCopyBlock.includes("render();"),
  "Copy Command Brief should redraw the Command Center after saving the seed.",
);

const approvalStart = app.indexOf('if (action === "set-command-learning-approval")');
const approvalEnd = app.indexOf('if (action === "copy-command-memory")', approvalStart);
const approvalBlock = approvalStart >= 0 && approvalEnd > approvalStart ? app.slice(approvalStart, approvalEnd) : "";
assert(
  approvalBlock.includes("persistCommandMemory(state.commandMemory)"),
  "Learning Approval Lane should persist the selected decision.",
);
assert(
  approvalBlock.includes("releaseReceipt"),
  "Learning Approval Lane should persist the Learning Release Receipt.",
);
assert(
  approvalBlock.includes("reviewCue"),
  "Learning Approval Lane should persist the Learning Review Cue.",
);
assert(
  approvalBlock.includes("evidenceLens"),
  "Learning Approval Lane should persist the Evidence Confidence Lens.",
);
assert(
  approvalBlock.includes("confidenceRibbon"),
  "Learning Approval Lane should persist the Confidence History Ribbon.",
);
assert(
  approvalBlock.includes("observationOutcome"),
  "Learning Approval Lane should persist the Observation Outcome Slot.",
);
assert(
  approvalBlock.includes("proofAttachmentCue"),
  "Learning Approval Lane should persist the Outcome Proof Attachment Cue.",
);
assert(
  approvalBlock.includes("proofReviewGate"),
  "Learning Approval Lane should persist the Proof Review Decision Gate.",
);
assert(
  approvalBlock.includes("reuseReadinessLock"),
  "Learning Approval Lane should persist the Learning Reuse Readiness Lock.",
);
assert(
  approvalBlock.includes("guidanceInfluencePreview"),
  "Learning Approval Lane should persist the Local Guidance Influence Preview.",
);
assert(
  approvalBlock.includes("localInfluenceFeedbackPulse"),
  "Learning Approval Lane should persist the Local Influence Feedback Pulse.",
);
assert(
  approvalBlock.includes("localGuidanceActivationGate"),
  "Learning Approval Lane should persist the Local Guidance Activation Gate.",
);
assert(
  approvalBlock.includes("localGuidanceCanaryMonitor"),
  "Learning Approval Lane should persist the Local Guidance Canary Monitor.",
);
assert(
  approvalBlock.includes("localCanaryGraduationGate"),
  "Learning Approval Lane should persist the Local Canary Graduation Gate.",
);
assert(
  approvalBlock.includes("learningLedger"),
  "Learning Approval Lane should persist the Learning Ledger.",
);
assert(
  approvalBlock.includes("learningSafetyReceipt"),
  "Learning Approval Lane should persist the Learning Safety Receipt.",
);
assert(
  approvalBlock.includes("globalLearningPassport"),
  "Learning Approval Lane should persist the Global Learning Passport.",
);
assert(
  approvalBlock.includes("marketFitGate"),
  "Learning Approval Lane should persist the Market Fit Gate.",
);
assert(
  approvalBlock.includes("countryLaunchReceipt"),
  "Learning Approval Lane should persist the Country Launch Receipt.",
);
assert(
  approvalBlock.includes("secondCountryExpansionGate"),
  "Learning Approval Lane should persist the Second Country Expansion Gate.",
);
assert(
  approvalBlock.includes("countryTransferDeltaMap"),
  "Learning Approval Lane should persist the Country Transfer Delta Map.",
);
assert(
  approvalBlock.includes("transferReadinessScore"),
  "Learning Approval Lane should persist the Transfer Readiness Score.",
);
assert(
  approvalBlock.includes("transferActionPacket"),
  "Learning Approval Lane should persist the Transfer Action Packet.",
);
assert(
  approvalBlock.includes("transferLaunchReceipt"),
  "Learning Approval Lane should persist the Transfer Launch Receipt.",
);
assert(
  approvalBlock.includes("transferOutcomeMonitor"),
  "Learning Approval Lane should persist the Transfer Outcome Monitor.",
);
assert(
  approvalBlock.includes("transferLearningTrustGate"),
  "Learning Approval Lane should persist the Transfer Learning Trust Gate.",
);
assert(
  approvalBlock.includes("tenantLearningPolicyStudio"),
  "Learning Approval Lane should persist the Tenant Learning Policy Studio.",
);
assert(
  approvalBlock.includes("tenantPolicyImpactPreview"),
  "Learning Approval Lane should persist the Tenant Policy Impact Preview.",
);
assert(
  approvalBlock.includes("tenantOutcomeLearningLoop"),
  "Learning Approval Lane should persist the Tenant Outcome Learning Loop.",
);
assert(
  approvalBlock.includes("tenantReinforcementRewardGate"),
  "Learning Approval Lane should persist the Tenant Reinforcement Reward Gate.",
);
assert(
  approvalBlock.includes("tenantReinforcementCanaryPlan"),
  "Learning Approval Lane should persist the Tenant Reinforcement Canary Plan.",
);
assert(
  approvalBlock.includes("tenantReinforcementCanaryWatch"),
  "Learning Approval Lane should persist the Tenant Reinforcement Canary Watch.",
);
assert(
  approvalBlock.includes("tenantReinforcementGraduationGate"),
  "Learning Approval Lane should persist the Tenant Reinforcement Graduation Gate.",
);
assert(
  approvalBlock.includes("tenantReinforcementReusePassport"),
  "Learning Approval Lane should persist the Tenant Reinforcement Reuse Passport.",
);
assert(
  approvalBlock.includes("tenantReinforcementReuseFitPreview"),
  "Learning Approval Lane should persist the Tenant Reinforcement Reuse Fit Preview.",
);
assert(
  approvalBlock.includes("tenantReinforcementReuseActivationReceipt"),
  "Learning Approval Lane should persist the Tenant Reinforcement Reuse Activation Receipt.",
);

assert(css.includes(".command-reuse-readiness-lock"), "styles.css is missing the Learning Reuse Readiness Lock panel.");
assert(css.includes(".command-reuse-readiness-grid"), "styles.css is missing the Learning Reuse Readiness Lock grid.");
assert(css.includes(".command-influence-preview"), "styles.css is missing the Local Guidance Influence Preview panel.");
assert(css.includes(".command-influence-preview-grid"), "styles.css is missing the Local Guidance Influence Preview grid.");
assert(css.includes(".command-influence-feedback-pulse"), "styles.css is missing the Local Influence Feedback Pulse panel.");
assert(css.includes(".command-influence-feedback-grid"), "styles.css is missing the Local Influence Feedback Pulse grid.");
assert(css.includes(".command-guidance-activation-gate"), "styles.css is missing the Local Guidance Activation Gate panel.");
assert(css.includes(".command-guidance-activation-grid"), "styles.css is missing the Local Guidance Activation Gate grid.");
assert(css.includes(".command-guidance-canary-monitor"), "styles.css is missing the Local Guidance Canary Monitor panel.");
assert(css.includes(".command-guidance-canary-grid"), "styles.css is missing the Local Guidance Canary Monitor grid.");
assert(css.includes(".command-canary-graduation-gate"), "styles.css is missing the Local Canary Graduation Gate panel.");
assert(css.includes(".command-canary-graduation-grid"), "styles.css is missing the Local Canary Graduation Gate grid.");
assert(css.includes(".command-learning-ledger"), "styles.css is missing the Learning Ledger panel.");
assert(css.includes(".command-learning-ledger-grid"), "styles.css is missing the Learning Ledger grid.");
assert(css.includes(".command-learning-safety-receipt"), "styles.css is missing the Learning Safety Receipt panel.");
assert(css.includes(".command-learning-safety-grid"), "styles.css is missing the Learning Safety Receipt grid.");
assert(css.includes(".command-global-learning-passport"), "styles.css is missing the Global Learning Passport panel.");
assert(css.includes(".command-global-passport-grid"), "styles.css is missing the Global Learning Passport grid.");
assert(css.includes(".command-market-fit-gate"), "styles.css is missing the Market Fit Gate panel.");
assert(css.includes(".command-market-fit-grid"), "styles.css is missing the Market Fit Gate grid.");
assert(css.includes(".command-country-launch-receipt"), "styles.css is missing the Country Launch Receipt panel.");
assert(css.includes(".command-country-launch-grid"), "styles.css is missing the Country Launch Receipt grid.");
assert(css.includes(".command-second-country-expansion-gate"), "styles.css is missing the Second Country Expansion Gate panel.");
assert(css.includes(".command-second-country-grid"), "styles.css is missing the Second Country Expansion Gate grid.");
assert(css.includes(".command-transfer-delta-map"), "styles.css is missing the Country Transfer Delta Map panel.");
assert(css.includes(".command-transfer-delta-grid"), "styles.css is missing the Country Transfer Delta Map grid.");
assert(css.includes(".command-transfer-readiness-score"), "styles.css is missing the Transfer Readiness Score panel.");
assert(css.includes(".command-transfer-readiness-grid"), "styles.css is missing the Transfer Readiness Score grid.");
assert(css.includes(".command-transfer-action-packet"), "styles.css is missing the Transfer Action Packet panel.");
assert(css.includes(".command-transfer-action-grid"), "styles.css is missing the Transfer Action Packet grid.");
assert(css.includes(".command-transfer-launch-receipt"), "styles.css is missing the Transfer Launch Receipt panel.");
assert(css.includes(".command-transfer-launch-grid"), "styles.css is missing the Transfer Launch Receipt grid.");
assert(css.includes(".command-transfer-outcome-monitor"), "styles.css is missing the Transfer Outcome Monitor panel.");
assert(css.includes(".command-transfer-outcome-grid"), "styles.css is missing the Transfer Outcome Monitor grid.");
assert(css.includes(".command-transfer-trust-gate"), "styles.css is missing the Transfer Learning Trust Gate panel.");
assert(css.includes(".command-transfer-trust-grid"), "styles.css is missing the Transfer Learning Trust Gate grid.");
assert(css.includes(".command-tenant-policy-studio"), "styles.css is missing the Tenant Learning Policy Studio panel.");
assert(css.includes(".command-tenant-policy-grid"), "styles.css is missing the Tenant Learning Policy Studio grid.");
assert(css.includes(".command-tenant-impact-preview"), "styles.css is missing the Tenant Policy Impact Preview panel.");
assert(css.includes(".command-tenant-impact-grid"), "styles.css is missing the Tenant Policy Impact Preview grid.");
assert(css.includes(".command-tenant-outcome-loop"), "styles.css is missing the Tenant Outcome Learning Loop panel.");
assert(css.includes(".command-tenant-outcome-grid"), "styles.css is missing the Tenant Outcome Learning Loop grid.");
assert(css.includes(".command-tenant-reward-gate"), "styles.css is missing the Tenant Reinforcement Reward Gate panel.");
assert(css.includes(".command-tenant-reward-grid"), "styles.css is missing the Tenant Reinforcement Reward Gate grid.");
assert(css.includes(".command-tenant-canary-plan"), "styles.css is missing the Tenant Reinforcement Canary Plan panel.");
assert(css.includes(".command-tenant-canary-grid"), "styles.css is missing the Tenant Reinforcement Canary Plan grid.");
assert(css.includes(".command-tenant-canary-watch"), "styles.css is missing the Tenant Reinforcement Canary Watch panel.");
assert(css.includes(".command-tenant-watch-grid"), "styles.css is missing the Tenant Reinforcement Canary Watch grid.");
assert(css.includes(".command-tenant-graduation-gate"), "styles.css is missing the Tenant Reinforcement Graduation Gate panel.");
assert(css.includes(".command-tenant-graduation-grid"), "styles.css is missing the Tenant Reinforcement Graduation Gate grid.");
assert(css.includes(".command-tenant-reuse-passport"), "styles.css is missing the Tenant Reinforcement Reuse Passport panel.");
assert(css.includes(".command-tenant-reuse-grid"), "styles.css is missing the Tenant Reinforcement Reuse Passport grid.");
assert(css.includes(".command-tenant-fit-preview"), "styles.css is missing the Tenant Reinforcement Reuse Fit Preview panel.");
assert(css.includes(".command-tenant-fit-grid"), "styles.css is missing the Tenant Reinforcement Reuse Fit Preview grid.");
assert(css.includes(".command-tenant-activation-receipt"), "styles.css is missing the Tenant Reinforcement Reuse Activation Receipt panel.");
assert(css.includes(".command-tenant-activation-grid"), "styles.css is missing the Tenant Reinforcement Reuse Activation Receipt grid.");
assert(css.includes(".command-guidance-flight-deck"), "styles.css is missing the Guidance Flight Deck panel.");
assert(css.includes(".command-guidance-flight-lanes"), "styles.css is missing the Guidance Flight Deck lanes.");
assert(css.includes(".command-guidance-flight-guardrails"), "styles.css is missing the Guidance Flight Deck guardrails.");
assert(css.includes(".command-guidance-flight-recorder"), "styles.css is missing the Guidance Flight Recorder panel.");
assert(css.includes(".command-guidance-recorder-chapters"), "styles.css is missing the Guidance Flight Recorder chapters.");
assert(css.includes(".command-guidance-recorder-timeline"), "styles.css is missing the Guidance Flight Recorder timeline.");
assert(css.includes(".command-guidance-review-radar"), "styles.css is missing the Guidance Review Radar panel.");
assert(css.includes(".command-guidance-radar-signals"), "styles.css is missing the Guidance Review Radar signals.");
assert(css.includes(".command-guidance-radar-focus"), "styles.css is missing the Guidance Review Radar focus grid.");
assert(css.includes(".command-guidance-decision-brief"), "styles.css is missing the Guidance Decision Brief panel.");
assert(css.includes(".command-guidance-decision-grid"), "styles.css is missing the Guidance Decision Brief grid.");
assert(css.includes(".command-guidance-decision-signoff"), "styles.css is missing the Guidance Decision Brief signoff grid.");
assert(css.includes(".command-guidance-commitment-receipt"), "styles.css is missing the Guidance Commitment Receipt panel.");
assert(css.includes(".command-guidance-commitment-grid"), "styles.css is missing the Guidance Commitment Receipt grid.");
assert(css.includes(".command-guidance-commitment-checkpoints"), "styles.css is missing the Guidance Commitment Receipt checkpoints.");
assert(css.includes(".command-guidance-outcome-watch"), "styles.css is missing the Guidance Outcome Watch panel.");
assert(css.includes(".command-guidance-outcome-grid"), "styles.css is missing the Guidance Outcome Watch grid.");
assert(css.includes(".command-guidance-outcome-checkpoints"), "styles.css is missing the Guidance Outcome Watch checkpoints.");
assert(css.includes(".command-guidance-learning-capture"), "styles.css is missing the Guidance Learning Capture panel.");
assert(css.includes(".command-guidance-learning-grid"), "styles.css is missing the Guidance Learning Capture grid.");
assert(css.includes(".command-guidance-learning-controls"), "styles.css is missing the Guidance Learning Capture controls.");
assert(css.includes(".command-guidance-release-queue"), "styles.css is missing the Guidance Release Queue panel.");
assert(css.includes(".command-guidance-release-grid"), "styles.css is missing the Guidance Release Queue grid.");
assert(css.includes(".command-guidance-release-controls"), "styles.css is missing the Guidance Release Queue controls.");
assert(css.includes(".command-guidance-council-intake"), "styles.css is missing the Guidance Council Intake panel.");
assert(css.includes(".command-guidance-council-grid"), "styles.css is missing the Guidance Council Intake grid.");
assert(css.includes(".command-guidance-council-controls"), "styles.css is missing the Guidance Council Intake controls.");
assert(css.includes(".command-guidance-council-decision-gate"), "styles.css is missing the Guidance Council Decision Gate panel.");
assert(css.includes(".command-guidance-council-decision-grid"), "styles.css is missing the Guidance Council Decision Gate grid.");
assert(css.includes(".command-guidance-council-decision-controls"), "styles.css is missing the Guidance Council Decision Gate controls.");
assert(css.includes(".command-guidance-license-receipt"), "styles.css is missing the Guidance License Receipt panel.");
assert(css.includes(".command-guidance-license-grid"), "styles.css is missing the Guidance License Receipt grid.");
assert(css.includes(".command-guidance-license-controls"), "styles.css is missing the Guidance License Receipt controls.");
assert(css.includes(".command-guidance-expiry-watch"), "styles.css is missing the License Expiry Watch panel.");
assert(css.includes(".command-guidance-expiry-grid"), "styles.css is missing the License Expiry Watch grid.");
assert(css.includes(".command-guidance-expiry-controls"), "styles.css is missing the License Expiry Watch controls.");
assert(css.includes(".command-guidance-consent-renewal"), "styles.css is missing the Consent Renewal Lane panel.");
assert(css.includes(".command-guidance-consent-grid"), "styles.css is missing the Consent Renewal Lane grid.");
assert(css.includes(".command-guidance-consent-controls"), "styles.css is missing the Consent Renewal Lane controls.");
assert(css.includes(".command-guidance-outcome-review"), "styles.css is missing the Receipt Outcome Review panel.");
assert(css.includes(".command-guidance-outcome-review-grid"), "styles.css is missing the Receipt Outcome Review grid.");
assert(css.includes(".command-guidance-outcome-review-controls"), "styles.css is missing the Receipt Outcome Review controls.");
assert(css.includes(".command-guidance-retirement-receipt"), "styles.css is missing the License Retirement Receipt panel.");
assert(css.includes(".command-guidance-retirement-grid"), "styles.css is missing the License Retirement Receipt grid.");
assert(css.includes(".command-guidance-retirement-controls"), "styles.css is missing the License Retirement Receipt controls.");
assert(css.includes(".command-guidance-renewal-audit"), "styles.css is missing the Renewal Audit Pack panel.");
assert(css.includes(".command-guidance-audit-grid"), "styles.css is missing the Renewal Audit Pack grid.");
assert(css.includes(".command-guidance-audit-controls"), "styles.css is missing the Renewal Audit Pack controls.");
assert(css.includes(".command-guidance-renewal-ledger"), "styles.css is missing the Outcome Renewal Ledger panel.");
assert(css.includes(".command-guidance-ledger-grid"), "styles.css is missing the Outcome Renewal Ledger grid.");
assert(css.includes(".command-guidance-ledger-controls"), "styles.css is missing the Outcome Renewal Ledger controls.");
assert(css.includes(".command-guidance-appeal-lane"), "styles.css is missing the Retirement Appeal Lane panel.");
assert(css.includes(".command-guidance-appeal-grid"), "styles.css is missing the Retirement Appeal Lane grid.");
assert(css.includes(".command-guidance-appeal-controls"), "styles.css is missing the Retirement Appeal Lane controls.");
assert(css.includes(".command-guidance-signoff-trail"), "styles.css is missing the Audit Signoff Trail panel.");
assert(css.includes(".command-guidance-signoff-grid"), "styles.css is missing the Audit Signoff Trail grid.");
assert(css.includes(".command-guidance-signoff-controls"), "styles.css is missing the Audit Signoff Trail controls.");
assert(css.includes(".command-guidance-ledger-trend"), "styles.css is missing the Ledger Trend Watch panel.");
assert(css.includes(".command-guidance-trend-grid"), "styles.css is missing the Ledger Trend Watch grid.");
assert(css.includes(".command-guidance-trend-controls"), "styles.css is missing the Ledger Trend Watch controls.");
assert(css.includes(".command-guidance-appeal-decision"), "styles.css is missing the Appeal Decision Receipt panel.");
assert(css.includes(".command-guidance-appeal-decision-grid"), "styles.css is missing the Appeal Decision Receipt grid.");
assert(css.includes(".command-guidance-appeal-decision-controls"), "styles.css is missing the Appeal Decision Receipt controls.");
assert(css.includes(".command-guidance-signoff-outcome"), "styles.css is missing the Signoff Outcome Receipt panel.");
assert(css.includes(".command-guidance-signoff-outcome-grid"), "styles.css is missing the Signoff Outcome Receipt grid.");
assert(css.includes(".command-guidance-signoff-outcome-controls"), "styles.css is missing the Signoff Outcome Receipt controls.");
assert(css.includes(".command-guidance-trend-outcome"), "styles.css is missing the Trend Outcome Receipt panel.");
assert(css.includes(".command-guidance-trend-outcome-grid"), "styles.css is missing the Trend Outcome Receipt grid.");
assert(css.includes(".command-guidance-trend-outcome-controls"), "styles.css is missing the Trend Outcome Receipt controls.");
assert(css.includes(".command-guidance-appeal-watch"), "styles.css is missing the Appeal Decision Outcome Watch panel.");
assert(css.includes(".command-guidance-appeal-watch-grid"), "styles.css is missing the Appeal Decision Outcome Watch grid.");
assert(css.includes(".command-guidance-appeal-watch-controls"), "styles.css is missing the Appeal Decision Outcome Watch controls.");
assert(css.includes(".command-guidance-signoff-loop"), "styles.css is missing the Signoff Learning Loop panel.");
assert(css.includes(".command-guidance-signoff-loop-grid"), "styles.css is missing the Signoff Learning Loop grid.");
assert(css.includes(".command-guidance-signoff-loop-controls"), "styles.css is missing the Signoff Learning Loop controls.");
assert(css.includes(".command-guidance-trend-loop"), "styles.css is missing the Trend Learning Loop panel.");
assert(css.includes(".command-guidance-trend-loop-grid"), "styles.css is missing the Trend Learning Loop grid.");
assert(css.includes(".command-guidance-trend-loop-controls"), "styles.css is missing the Trend Learning Loop controls.");
assert(css.includes(".command-guidance-appeal-loop"), "styles.css is missing the Appeal Learning Loop panel.");
assert(css.includes(".command-guidance-appeal-loop-grid"), "styles.css is missing the Appeal Learning Loop grid.");
assert(css.includes(".command-guidance-appeal-loop-controls"), "styles.css is missing the Appeal Learning Loop controls.");
assert(css.includes(".command-guidance-signoff-governance"), "styles.css is missing the Signoff Loop Governance panel.");
assert(css.includes(".command-guidance-signoff-governance-grid"), "styles.css is missing the Signoff Loop Governance grid.");
assert(css.includes(".command-guidance-signoff-governance-controls"), "styles.css is missing the Signoff Loop Governance controls.");
assert(css.includes(".command-guidance-trend-governance"), "styles.css is missing the Trend Loop Governance panel.");
assert(css.includes(".command-guidance-trend-governance-grid"), "styles.css is missing the Trend Loop Governance grid.");
assert(css.includes(".command-guidance-trend-governance-controls"), "styles.css is missing the Trend Loop Governance controls.");
assert(css.includes(".command-guidance-appeal-governance"), "styles.css is missing the Appeal Loop Governance panel.");
assert(css.includes(".command-guidance-appeal-governance-grid"), "styles.css is missing the Appeal Loop Governance grid.");
assert(css.includes(".command-guidance-appeal-governance-controls"), "styles.css is missing the Appeal Loop Governance controls.");
assert(css.includes(".command-guidance-release-receipt"), "styles.css is missing the Governance Release Receipt panel.");
assert(css.includes(".command-guidance-release-receipt-grid"), "styles.css is missing the Governance Release Receipt grid.");
assert(css.includes(".command-guidance-release-receipt-controls"), "styles.css is missing the Governance Release Receipt controls.");
assert(css.includes(".command-guidance-outcome-monitor"), "styles.css is missing the Governance Outcome Monitor panel.");
assert(css.includes(".command-guidance-outcome-monitor-grid"), "styles.css is missing the Governance Outcome Monitor grid.");
assert(css.includes(".command-guidance-outcome-monitor-controls"), "styles.css is missing the Governance Outcome Monitor controls.");
assert(css.includes(".command-guidance-rollback-lane"), "styles.css is missing the Governance Rollback Lane panel.");
assert(css.includes(".command-guidance-rollback-lane-grid"), "styles.css is missing the Governance Rollback Lane grid.");
assert(css.includes(".command-guidance-rollback-lane-controls"), "styles.css is missing the Governance Rollback Lane controls.");
assert(css.includes(".command-guidance-release-archive"), "styles.css is missing the Governance Release Archive panel.");
assert(css.includes(".command-guidance-release-archive-grid"), "styles.css is missing the Governance Release Archive grid.");
assert(css.includes(".command-guidance-release-archive-controls"), "styles.css is missing the Governance Release Archive controls.");
assert(css.includes(".command-guidance-proof-repair-queue"), "styles.css is missing the Governance Proof Repair Queue panel.");
assert(css.includes(".command-guidance-proof-repair-queue-grid"), "styles.css is missing the Governance Proof Repair Queue grid.");
assert(css.includes(".command-guidance-proof-repair-queue-controls"), "styles.css is missing the Governance Proof Repair Queue controls.");
assert(css.includes(".command-guidance-calm-closeout"), "styles.css is missing the Governance Calm Closeout panel.");
assert(css.includes(".command-guidance-calm-closeout-grid"), "styles.css is missing the Governance Calm Closeout grid.");
assert(css.includes(".command-guidance-calm-closeout-controls"), "styles.css is missing the Governance Calm Closeout controls.");
assert(css.includes(".command-guidance-audit-export"), "styles.css is missing the Governance Audit Export panel.");
assert(css.includes(".command-guidance-audit-export-grid"), "styles.css is missing the Governance Audit Export grid.");
assert(css.includes(".command-guidance-audit-export-controls"), "styles.css is missing the Governance Audit Export controls.");
assert(css.includes(".command-guidance-proof-sla"), "styles.css is missing the Governance Proof SLA panel.");
assert(css.includes(".command-guidance-proof-sla-grid"), "styles.css is missing the Governance Proof SLA grid.");
assert(css.includes(".command-guidance-proof-sla-controls"), "styles.css is missing the Governance Proof SLA controls.");
assert(css.includes(".command-guidance-launch-evidence-packet"), "styles.css is missing the Governance Launch Evidence Packet panel.");
assert(css.includes(".command-launch-evidence-preview"), "styles.css is missing the top-level Governance Launch Evidence Packet preview.");
assert(css.includes(".command-guidance-launch-evidence-packet-grid"), "styles.css is missing the Governance Launch Evidence Packet grid.");
assert(css.includes(".command-guidance-launch-evidence-packet-controls"), "styles.css is missing the Governance Launch Evidence Packet controls.");
assert(css.includes(".command-governance-reviewer-console"), "styles.css is missing the Governance Reviewer Console panel.");
assert(css.includes(".command-reviewer-console-preview"), "styles.css is missing the top-level Governance Reviewer Console preview.");
assert(css.includes(".command-governance-reviewer-console-grid"), "styles.css is missing the Governance Reviewer Console grid.");
assert(css.includes(".command-governance-reviewer-console-lanes"), "styles.css is missing the Governance Reviewer Console lanes.");
assert(css.includes(".command-governance-reviewer-console-controls"), "styles.css is missing the Governance Reviewer Console controls.");
assert(css.includes(".command-governance-launch-gate-score"), "styles.css is missing the Governance Launch Gate Score panel.");
assert(css.includes(".command-launch-gate-score-preview"), "styles.css is missing the top-level Governance Launch Gate Score preview.");
assert(css.includes(".command-governance-launch-gate-score-grid"), "styles.css is missing the Governance Launch Gate Score grid.");
assert(css.includes(".command-governance-launch-gate-score-checks"), "styles.css is missing the Governance Launch Gate Score checks.");
assert(css.includes(".command-governance-launch-gate-score-controls"), "styles.css is missing the Governance Launch Gate Score controls.");
assert(css.includes(".command-governance-pilot-handoff-board"), "styles.css is missing the Governance Pilot Handoff Board panel.");
assert(css.includes(".command-pilot-handoff-board-preview"), "styles.css is missing the top-level Governance Pilot Handoff Board preview.");
assert(css.includes(".command-governance-pilot-handoff-board-grid"), "styles.css is missing the Governance Pilot Handoff Board grid.");
assert(css.includes(".command-governance-pilot-handoff-board-lanes"), "styles.css is missing the Governance Pilot Handoff Board lanes.");
assert(css.includes(".command-governance-pilot-handoff-board-controls"), "styles.css is missing the Governance Pilot Handoff Board controls.");
assert(css.includes(".command-governance-launch-rehearsal-room"), "styles.css is missing the Governance Launch Rehearsal Room panel.");
assert(css.includes(".command-launch-rehearsal-room-preview"), "styles.css is missing the top-level Governance Launch Rehearsal Room preview.");
assert(css.includes(".command-governance-launch-rehearsal-room-grid"), "styles.css is missing the Governance Launch Rehearsal Room grid.");
assert(css.includes(".command-governance-launch-rehearsal-room-scripts"), "styles.css is missing the Governance Launch Rehearsal Room scripts.");
assert(css.includes(".command-governance-launch-rehearsal-room-controls"), "styles.css is missing the Governance Launch Rehearsal Room controls.");
assert(css.includes(".command-governance-first-pilot-readiness-room"), "styles.css is missing the Governance First Pilot Readiness Room panel.");
assert(css.includes(".command-first-pilot-readiness-room-preview"), "styles.css is missing the top-level Governance First Pilot Readiness Room preview.");
assert(css.includes(".command-governance-first-pilot-readiness-room-grid"), "styles.css is missing the Governance First Pilot Readiness Room grid.");
assert(css.includes(".command-governance-first-pilot-readiness-room-gates"), "styles.css is missing the Governance First Pilot Readiness Room gates.");
assert(css.includes(".command-governance-first-pilot-readiness-room-controls"), "styles.css is missing the Governance First Pilot Readiness Room controls.");
assert(css.includes(".command-governance-pilot-acceptance-receipt"), "styles.css is missing the Governance Pilot Acceptance Receipt panel.");
assert(css.includes(".command-pilot-acceptance-receipt-preview"), "styles.css is missing the top-level Governance Pilot Acceptance Receipt preview.");
assert(css.includes(".command-governance-pilot-acceptance-receipt-grid"), "styles.css is missing the Governance Pilot Acceptance Receipt grid.");
assert(css.includes(".command-governance-pilot-acceptance-receipt-terms"), "styles.css is missing the Governance Pilot Acceptance Receipt terms.");
assert(css.includes(".command-governance-pilot-acceptance-receipt-controls"), "styles.css is missing the Governance Pilot Acceptance Receipt controls.");
assert(css.includes(".command-governance-launch-proof-board"), "styles.css is missing the Governance Launch Proof Board panel.");
assert(css.includes(".command-launch-proof-board-preview"), "styles.css is missing the top-level Governance Launch Proof Board preview.");
assert(css.includes(".command-governance-launch-proof-board-grid"), "styles.css is missing the Governance Launch Proof Board grid.");
assert(css.includes(".command-governance-launch-proof-board-evidence"), "styles.css is missing the Governance Launch Proof Board evidence.");
assert(css.includes(".command-governance-launch-proof-board-controls"), "styles.css is missing the Governance Launch Proof Board controls.");
assert(css.includes(".command-governance-first-pilot-operating-rhythm"), "styles.css is missing the Governance First Pilot Operating Rhythm panel.");
assert(css.includes(".command-first-pilot-operating-rhythm-preview"), "styles.css is missing the top-level Governance First Pilot Operating Rhythm preview.");
assert(css.includes(".command-governance-first-pilot-operating-rhythm-grid"), "styles.css is missing the Governance First Pilot Operating Rhythm grid.");
assert(css.includes(".command-governance-first-pilot-operating-rhythm-agenda"), "styles.css is missing the Governance First Pilot Operating Rhythm agenda.");
assert(css.includes(".command-governance-first-pilot-operating-rhythm-controls"), "styles.css is missing the Governance First Pilot Operating Rhythm controls.");
assert(css.includes(".command-governance-pilot-sponsor-update"), "styles.css is missing the Governance Pilot Sponsor Update panel.");
assert(css.includes(".command-pilot-sponsor-update-preview"), "styles.css is missing the top-level Governance Pilot Sponsor Update preview.");
assert(css.includes(".command-governance-pilot-sponsor-update-grid"), "styles.css is missing the Governance Pilot Sponsor Update grid.");
assert(css.includes(".command-governance-pilot-sponsor-update-message"), "styles.css is missing the Governance Pilot Sponsor Update message lane.");
assert(css.includes(".command-governance-pilot-sponsor-update-controls"), "styles.css is missing the Governance Pilot Sponsor Update controls.");
assert(css.includes(".command-governance-launch-support-desk"), "styles.css is missing the Governance Launch Support Desk panel.");
assert(css.includes(".command-launch-support-desk-preview"), "styles.css is missing the top-level Governance Launch Support Desk preview.");
assert(css.includes(".command-governance-launch-support-desk-grid"), "styles.css is missing the Governance Launch Support Desk grid.");
assert(css.includes(".command-governance-launch-support-desk-queue"), "styles.css is missing the Governance Launch Support Desk queue.");
assert(css.includes(".command-governance-launch-support-desk-controls"), "styles.css is missing the Governance Launch Support Desk controls.");
assert(css.includes(".command-governance-pilot-outcome-ledger"), "styles.css is missing the Governance Pilot Outcome Ledger panel.");
assert(css.includes(".command-pilot-outcome-ledger-preview"), "styles.css is missing the top-level Governance Pilot Outcome Ledger preview.");
assert(css.includes(".command-governance-pilot-outcome-ledger-grid"), "styles.css is missing the Governance Pilot Outcome Ledger grid.");
assert(css.includes(".command-governance-pilot-outcome-ledger-entries"), "styles.css is missing the Governance Pilot Outcome Ledger entries.");
assert(css.includes(".command-governance-pilot-outcome-ledger-controls"), "styles.css is missing the Governance Pilot Outcome Ledger controls.");
assert(css.includes(".command-governance-sponsor-decision-receipt"), "styles.css is missing the Governance Sponsor Decision Receipt panel.");
assert(css.includes(".command-sponsor-decision-receipt-preview"), "styles.css is missing the top-level Governance Sponsor Decision Receipt preview.");
assert(css.includes(".command-governance-sponsor-decision-receipt-grid"), "styles.css is missing the Governance Sponsor Decision Receipt grid.");
assert(css.includes(".command-governance-sponsor-decision-receipt-commitments"), "styles.css is missing the Governance Sponsor Decision Receipt commitments.");
assert(css.includes(".command-governance-sponsor-decision-receipt-controls"), "styles.css is missing the Governance Sponsor Decision Receipt controls.");
assert(css.includes(".command-governance-pilot-support-closeout"), "styles.css is missing the Governance Pilot Support Closeout panel.");
assert(css.includes(".command-pilot-support-closeout-preview"), "styles.css is missing the top-level Governance Pilot Support Closeout preview.");
assert(css.includes(".command-governance-pilot-support-closeout-grid"), "styles.css is missing the Governance Pilot Support Closeout grid.");
assert(css.includes(".command-governance-pilot-support-closeout-closeout"), "styles.css is missing the Governance Pilot Support Closeout closeout list.");
assert(css.includes(".command-governance-pilot-support-closeout-controls"), "styles.css is missing the Governance Pilot Support Closeout controls.");
assert(css.includes(".command-governance-pilot-learning-release"), "styles.css is missing the Governance Pilot Learning Release panel.");
assert(css.includes(".command-pilot-learning-release-preview"), "styles.css is missing the top-level Governance Pilot Learning Release preview.");
assert(css.includes(".command-governance-pilot-learning-release-grid"), "styles.css is missing the Governance Pilot Learning Release grid.");
assert(css.includes(".command-governance-pilot-learning-release-lanes"), "styles.css is missing the Governance Pilot Learning Release lanes.");
assert(css.includes(".command-governance-pilot-learning-release-controls"), "styles.css is missing the Governance Pilot Learning Release controls.");
assert(css.includes(".command-governance-sponsor-expansion-gate"), "styles.css is missing the Governance Sponsor Expansion Gate panel.");
assert(css.includes(".command-sponsor-expansion-gate-preview"), "styles.css is missing the top-level Governance Sponsor Expansion Gate preview.");
assert(css.includes(".command-governance-sponsor-expansion-gate-grid"), "styles.css is missing the Governance Sponsor Expansion Gate grid.");
assert(css.includes(".command-governance-sponsor-expansion-gate-lanes"), "styles.css is missing the Governance Sponsor Expansion Gate lanes.");
assert(css.includes(".command-governance-sponsor-expansion-gate-controls"), "styles.css is missing the Governance Sponsor Expansion Gate controls.");
assert(css.includes(".command-governance-launch-expansion-receipt"), "styles.css is missing the Governance Launch Expansion Receipt panel.");
assert(css.includes(".command-launch-expansion-receipt-preview"), "styles.css is missing the top-level Governance Launch Expansion Receipt preview.");
assert(css.includes(".command-governance-launch-expansion-receipt-grid"), "styles.css is missing the Governance Launch Expansion Receipt grid.");
assert(css.includes(".command-governance-launch-expansion-receipt-receipt"), "styles.css is missing the Governance Launch Expansion Receipt receipt list.");
assert(css.includes(".command-governance-launch-expansion-receipt-controls"), "styles.css is missing the Governance Launch Expansion Receipt controls.");
assert(css.includes(".command-governance-scaled-rollout-board"), "styles.css is missing the Governance Scaled Rollout Board panel.");
assert(css.includes(".command-scaled-rollout-board-preview"), "styles.css is missing the top-level Governance Scaled Rollout Board preview.");
assert(css.includes(".command-governance-scaled-rollout-board-grid"), "styles.css is missing the Governance Scaled Rollout Board grid.");
assert(css.includes(".command-governance-scaled-rollout-board-lanes"), "styles.css is missing the Governance Scaled Rollout Board lanes.");
assert(css.includes(".command-governance-scaled-rollout-board-controls"), "styles.css is missing the Governance Scaled Rollout Board controls.");
assert(css.includes(".command-governance-expansion-support-desk"), "styles.css is missing the Governance Expansion Support Desk panel.");
assert(css.includes(".command-expansion-support-desk-preview"), "styles.css is missing the top-level Governance Expansion Support Desk preview.");
assert(css.includes(".command-governance-expansion-support-desk-grid"), "styles.css is missing the Governance Expansion Support Desk grid.");
assert(css.includes(".command-governance-expansion-support-desk-queue"), "styles.css is missing the Governance Expansion Support Desk queue.");
assert(css.includes(".command-governance-expansion-support-desk-controls"), "styles.css is missing the Governance Expansion Support Desk controls.");
assert(css.includes(".command-governance-scaled-rollout-proof-board"), "styles.css is missing the Governance Scaled Rollout Proof Board panel.");
assert(css.includes(".command-scaled-rollout-proof-board-preview"), "styles.css is missing the top-level Governance Scaled Rollout Proof Board preview.");
assert(css.includes(".command-governance-scaled-rollout-proof-board-grid"), "styles.css is missing the Governance Scaled Rollout Proof Board grid.");
assert(css.includes(".command-governance-scaled-rollout-proof-board-evidence"), "styles.css is missing the Governance Scaled Rollout Proof Board evidence lanes.");
assert(css.includes(".command-governance-scaled-rollout-proof-board-controls"), "styles.css is missing the Governance Scaled Rollout Proof Board controls.");
assert(css.includes(".command-governance-rollout-sponsor-update"), "styles.css is missing the Governance Rollout Sponsor Update panel.");
assert(css.includes(".command-rollout-sponsor-update-preview"), "styles.css is missing the top-level Governance Rollout Sponsor Update preview.");
assert(css.includes(".command-governance-rollout-sponsor-update-grid"), "styles.css is missing the Governance Rollout Sponsor Update grid.");
assert(css.includes(".command-governance-rollout-sponsor-update-message"), "styles.css is missing the Governance Rollout Sponsor Update message lanes.");
assert(css.includes(".command-governance-rollout-sponsor-update-controls"), "styles.css is missing the Governance Rollout Sponsor Update controls.");
assert(css.includes(".command-governance-rollout-outcome-ledger"), "styles.css is missing the Governance Rollout Outcome Ledger panel.");
assert(css.includes(".command-rollout-outcome-ledger-preview"), "styles.css is missing the top-level Governance Rollout Outcome Ledger preview.");
assert(css.includes(".command-governance-rollout-outcome-ledger-grid"), "styles.css is missing the Governance Rollout Outcome Ledger grid.");
assert(css.includes(".command-governance-rollout-outcome-ledger-entries"), "styles.css is missing the Governance Rollout Outcome Ledger entries.");
assert(css.includes(".command-governance-rollout-outcome-ledger-controls"), "styles.css is missing the Governance Rollout Outcome Ledger controls.");
assert(css.includes(".command-governance-rollout-learning-receipt"), "styles.css is missing the Governance Rollout Learning Receipt panel.");
assert(css.includes(".command-rollout-learning-receipt-preview"), "styles.css is missing the top-level Governance Rollout Learning Receipt preview.");
assert(css.includes(".command-governance-rollout-learning-receipt-grid"), "styles.css is missing the Governance Rollout Learning Receipt grid.");
assert(css.includes(".command-governance-rollout-learning-receipt-lanes"), "styles.css is missing the Governance Rollout Learning Receipt lanes.");
assert(css.includes(".command-governance-rollout-learning-receipt-controls"), "styles.css is missing the Governance Rollout Learning Receipt controls.");
assert(css.includes(".command-governance-rollout-sponsor-decision-receipt"), "styles.css is missing the Governance Rollout Sponsor Decision Receipt panel.");
assert(css.includes(".command-rollout-sponsor-decision-receipt-preview"), "styles.css is missing the top-level Governance Rollout Sponsor Decision Receipt preview.");
assert(css.includes(".command-governance-rollout-sponsor-decision-receipt-grid"), "styles.css is missing the Governance Rollout Sponsor Decision Receipt grid.");
assert(css.includes(".command-governance-rollout-sponsor-decision-receipt-decisions"), "styles.css is missing the Governance Rollout Sponsor Decision Receipt decisions.");
assert(css.includes(".command-governance-rollout-sponsor-decision-receipt-controls"), "styles.css is missing the Governance Rollout Sponsor Decision Receipt controls.");
assert(css.includes(".command-governance-rollout-reuse-gate"), "styles.css is missing the Governance Rollout Reuse Gate panel.");
assert(css.includes(".command-rollout-reuse-gate-preview"), "styles.css is missing the top-level Governance Rollout Reuse Gate preview.");
assert(css.includes(".command-governance-rollout-reuse-gate-grid"), "styles.css is missing the Governance Rollout Reuse Gate grid.");
assert(css.includes(".command-governance-rollout-reuse-gate-lanes"), "styles.css is missing the Governance Rollout Reuse Gate lanes.");
assert(css.includes(".command-governance-rollout-reuse-gate-controls"), "styles.css is missing the Governance Rollout Reuse Gate controls.");
assert(css.includes(".command-governance-rollout-learning-review-room"), "styles.css is missing the Governance Rollout Learning Review Room panel.");
assert(css.includes(".command-rollout-learning-review-room-preview"), "styles.css is missing the top-level Governance Rollout Learning Review Room preview.");
assert(css.includes(".command-governance-rollout-learning-review-room-grid"), "styles.css is missing the Governance Rollout Learning Review Room grid.");
assert(css.includes(".command-governance-rollout-learning-review-room-checks"), "styles.css is missing the Governance Rollout Learning Review Room checks.");
assert(css.includes(".command-governance-rollout-learning-review-room-actions-list"), "styles.css is missing the Governance Rollout Learning Review Room action lanes.");
assert(css.includes(".command-governance-rollout-decision-audit-pack"), "styles.css is missing the Governance Rollout Decision Audit Pack panel.");
assert(css.includes(".command-rollout-decision-audit-pack-preview"), "styles.css is missing the top-level Governance Rollout Decision Audit Pack preview.");
assert(css.includes(".command-governance-rollout-decision-audit-pack-grid"), "styles.css is missing the Governance Rollout Decision Audit Pack grid.");
assert(css.includes(".command-governance-rollout-decision-audit-pack-evidence"), "styles.css is missing the Governance Rollout Decision Audit Pack evidence lanes.");
assert(css.includes(".command-governance-rollout-decision-audit-pack-handoff"), "styles.css is missing the Governance Rollout Decision Audit Pack handoff lanes.");
assert(css.includes(".command-governance-rollout-reuse-activation-receipt"), "styles.css is missing the Governance Rollout Reuse Activation Receipt panel.");
assert(css.includes(".command-rollout-reuse-activation-receipt-preview"), "styles.css is missing the top-level Governance Rollout Reuse Activation Receipt preview.");
assert(css.includes(".command-governance-rollout-reuse-activation-receipt-grid"), "styles.css is missing the Governance Rollout Reuse Activation Receipt grid.");
assert(css.includes(".command-governance-rollout-reuse-activation-receipt-surfaces"), "styles.css is missing the Governance Rollout Reuse Activation Receipt surface lanes.");
assert(css.includes(".command-governance-rollout-reuse-activation-receipt-controls"), "styles.css is missing the Governance Rollout Reuse Activation Receipt controls.");
assert(css.includes(".command-governance-rollout-activation-outcome-watch"), "styles.css is missing the Governance Rollout Activation Outcome Watch panel.");
assert(css.includes(".command-rollout-activation-outcome-watch-preview"), "styles.css is missing the top-level Governance Rollout Activation Outcome Watch preview.");
assert(css.includes(".command-governance-rollout-activation-outcome-watch-grid"), "styles.css is missing the Governance Rollout Activation Outcome Watch grid.");
assert(css.includes(".command-governance-rollout-activation-outcome-watch-signals"), "styles.css is missing the Governance Rollout Activation Outcome Watch signal lanes.");
assert(css.includes(".command-governance-rollout-activation-outcome-watch-controls"), "styles.css is missing the Governance Rollout Activation Outcome Watch controls.");
assert(css.includes(".command-governance-rollout-audit-closeout-receipt"), "styles.css is missing the Governance Rollout Audit Closeout Receipt panel.");
assert(css.includes(".command-rollout-audit-closeout-receipt-preview"), "styles.css is missing the top-level Governance Rollout Audit Closeout Receipt preview.");
assert(css.includes(".command-governance-rollout-audit-closeout-receipt-grid"), "styles.css is missing the Governance Rollout Audit Closeout Receipt grid.");
assert(css.includes(".command-governance-rollout-audit-closeout-receipt-audit"), "styles.css is missing the Governance Rollout Audit Closeout Receipt audit lanes.");
assert(css.includes(".command-governance-rollout-audit-closeout-receipt-controls"), "styles.css is missing the Governance Rollout Audit Closeout Receipt controls.");
assert(css.includes(".command-governance-rollout-launch-readiness-seal"), "styles.css is missing the Governance Rollout Launch Readiness Seal panel.");
assert(css.includes(".command-rollout-launch-readiness-seal-preview"), "styles.css is missing the top-level Governance Rollout Launch Readiness Seal preview.");
assert(css.includes(".command-governance-rollout-launch-readiness-seal-grid"), "styles.css is missing the Governance Rollout Launch Readiness Seal grid.");
assert(css.includes(".command-governance-rollout-launch-readiness-seal-readiness"), "styles.css is missing the Governance Rollout Launch Readiness Seal readiness lanes.");
assert(css.includes(".command-governance-rollout-launch-readiness-seal-controls"), "styles.css is missing the Governance Rollout Launch Readiness Seal controls.");
assert(css.includes(".command-governance-first-pilot-proof-bridge"), "styles.css is missing the Governance First Pilot Proof Bridge panel.");
assert(css.includes(".command-first-pilot-proof-bridge-preview"), "styles.css is missing the top-level Governance First Pilot Proof Bridge preview.");
assert(css.includes(".command-governance-first-pilot-proof-bridge-grid"), "styles.css is missing the Governance First Pilot Proof Bridge grid.");
assert(css.includes(".command-governance-first-pilot-proof-bridge-proof"), "styles.css is missing the Governance First Pilot Proof Bridge proof lanes.");
assert(css.includes(".command-governance-first-pilot-proof-bridge-controls"), "styles.css is missing the Governance First Pilot Proof Bridge controls.");
assert(css.includes(".command-governance-first-pilot-command-room"), "styles.css is missing the Governance First Pilot Command Room panel.");
assert(css.includes(".command-first-pilot-command-room-preview"), "styles.css is missing the top-level Governance First Pilot Command Room preview.");
assert(css.includes(".command-governance-first-pilot-command-room-grid"), "styles.css is missing the Governance First Pilot Command Room grid.");
assert(css.includes(".command-governance-first-pilot-command-room-lanes"), "styles.css is missing the Governance First Pilot Command Room day-one lanes.");
assert(css.includes(".command-governance-first-pilot-command-room-controls"), "styles.css is missing the Governance First Pilot Command Room controls.");
assert(css.includes(".command-governance-first-pilot-outcome-watch"), "styles.css is missing the Governance First Pilot Outcome Watch panel.");
assert(css.includes(".command-first-pilot-outcome-watch-preview"), "styles.css is missing the top-level Governance First Pilot Outcome Watch preview.");
assert(css.includes(".command-governance-first-pilot-outcome-watch-grid"), "styles.css is missing the Governance First Pilot Outcome Watch grid.");
assert(css.includes(".command-governance-first-pilot-outcome-watch-signals"), "styles.css is missing the Governance First Pilot Outcome Watch signals.");
assert(css.includes(".command-governance-first-pilot-outcome-watch-controls"), "styles.css is missing the Governance First Pilot Outcome Watch controls.");
assert(css.includes(".command-governance-first-pilot-support-receipt"), "styles.css is missing the Governance First Pilot Support Receipt panel.");
assert(css.includes(".command-first-pilot-support-receipt-preview"), "styles.css is missing the top-level Governance First Pilot Support Receipt preview.");
assert(css.includes(".command-governance-first-pilot-support-receipt-grid"), "styles.css is missing the Governance First Pilot Support Receipt grid.");
assert(css.includes(".command-governance-first-pilot-support-receipt-blockers"), "styles.css is missing the Governance First Pilot Support Receipt blockers.");
assert(css.includes(".command-governance-first-pilot-support-receipt-controls"), "styles.css is missing the Governance First Pilot Support Receipt controls.");
assert(css.includes(".command-governance-first-pilot-learning-room"), "styles.css is missing the Governance First Pilot Learning Room panel.");
assert(css.includes(".command-first-pilot-learning-room-preview"), "styles.css is missing the top-level Governance First Pilot Learning Room preview.");
assert(css.includes(".command-governance-first-pilot-learning-room-grid"), "styles.css is missing the Governance First Pilot Learning Room grid.");
assert(css.includes(".command-governance-first-pilot-learning-room-lanes"), "styles.css is missing the Governance First Pilot Learning Room lanes.");
assert(css.includes(".command-governance-first-pilot-learning-room-controls"), "styles.css is missing the Governance First Pilot Learning Room controls.");
assert(css.includes(".command-governance-first-pilot-expansion-decision"), "styles.css is missing the Governance First Pilot Expansion Decision panel.");
assert(css.includes(".command-first-pilot-expansion-decision-preview"), "styles.css is missing the top-level Governance First Pilot Expansion Decision preview.");
assert(css.includes(".command-governance-first-pilot-expansion-decision-grid"), "styles.css is missing the Governance First Pilot Expansion Decision grid.");
assert(css.includes(".command-governance-first-pilot-expansion-decision-options"), "styles.css is missing the Governance First Pilot Expansion Decision options.");
assert(css.includes(".command-governance-first-pilot-expansion-decision-controls"), "styles.css is missing the Governance First Pilot Expansion Decision controls.");
assert(css.includes(".command-governance-second-pilot-readiness"), "styles.css is missing the Governance Second Pilot Readiness panel.");
assert(css.includes(".command-second-pilot-readiness-preview"), "styles.css is missing the top-level Governance Second Pilot Readiness preview.");
assert(css.includes(".command-governance-second-pilot-readiness-grid"), "styles.css is missing the Governance Second Pilot Readiness grid.");
assert(css.includes(".command-governance-second-pilot-readiness-gates"), "styles.css is missing the Governance Second Pilot Readiness gates.");
assert(css.includes(".command-governance-second-pilot-readiness-controls"), "styles.css is missing the Governance Second Pilot Readiness controls.");
assert(css.includes(".command-governance-second-pilot-launch-room"), "styles.css is missing the Governance Second Pilot Launch Room panel.");
assert(css.includes(".command-second-pilot-launch-room-preview"), "styles.css is missing the top-level Governance Second Pilot Launch Room preview.");
assert(css.includes(".command-governance-second-pilot-launch-room-grid"), "styles.css is missing the Governance Second Pilot Launch Room grid.");
assert(css.includes(".command-governance-second-pilot-launch-room-brief"), "styles.css is missing the Governance Second Pilot Launch Room brief.");
assert(css.includes(".command-governance-second-pilot-launch-room-controls"), "styles.css is missing the Governance Second Pilot Launch Room controls.");
assert(css.includes(".command-governance-second-pilot-outcome-watch"), "styles.css is missing the Governance Second Pilot Outcome Watch panel.");
assert(css.includes(".command-second-pilot-outcome-watch-preview"), "styles.css is missing the top-level Governance Second Pilot Outcome Watch preview.");
assert(css.includes(".command-governance-second-pilot-outcome-watch-grid"), "styles.css is missing the Governance Second Pilot Outcome Watch grid.");
assert(css.includes(".command-governance-second-pilot-outcome-watch-signals"), "styles.css is missing the Governance Second Pilot Outcome Watch signals.");
assert(css.includes(".command-governance-second-pilot-outcome-watch-controls"), "styles.css is missing the Governance Second Pilot Outcome Watch controls.");
assert(css.includes(".command-governance-second-pilot-support-receipt"), "styles.css is missing the Governance Second Pilot Support Receipt panel.");
assert(css.includes(".command-second-pilot-support-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Support Receipt preview.");
assert(css.includes(".command-governance-second-pilot-support-receipt-grid"), "styles.css is missing the Governance Second Pilot Support Receipt grid.");
assert(css.includes(".command-governance-second-pilot-support-receipt-lines"), "styles.css is missing the Governance Second Pilot Support Receipt lines.");
assert(css.includes(".command-governance-second-pilot-support-receipt-controls"), "styles.css is missing the Governance Second Pilot Support Receipt controls.");
assert(css.includes(".command-governance-second-pilot-learning-room"), "styles.css is missing the Governance Second Pilot Learning Room panel.");
assert(css.includes(".command-second-pilot-learning-room-preview"), "styles.css is missing the top-level Governance Second Pilot Learning Room preview.");
assert(css.includes(".command-governance-second-pilot-learning-room-grid"), "styles.css is missing the Governance Second Pilot Learning Room grid.");
assert(css.includes(".command-governance-second-pilot-learning-room-lanes"), "styles.css is missing the Governance Second Pilot Learning Room lanes.");
assert(css.includes(".command-governance-second-pilot-learning-room-controls"), "styles.css is missing the Governance Second Pilot Learning Room controls.");
assert(css.includes(".command-governance-second-pilot-expansion-gate"), "styles.css is missing the Governance Second Pilot Expansion Gate panel.");
assert(css.includes(".command-second-pilot-expansion-gate-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Gate preview.");
assert(css.includes(".command-governance-second-pilot-expansion-gate-grid"), "styles.css is missing the Governance Second Pilot Expansion Gate grid.");
assert(css.includes(".command-governance-second-pilot-expansion-gate-options"), "styles.css is missing the Governance Second Pilot Expansion Gate options.");
assert(css.includes(".command-governance-second-pilot-expansion-gate-controls"), "styles.css is missing the Governance Second Pilot Expansion Gate controls.");
assert(css.includes(".command-governance-second-pilot-decision-audit-pack"), "styles.css is missing the Governance Second Pilot Decision Audit Pack panel.");
assert(css.includes(".command-second-pilot-decision-audit-pack-preview"), "styles.css is missing the top-level Governance Second Pilot Decision Audit Pack preview.");
assert(css.includes(".command-governance-second-pilot-decision-audit-pack-grid"), "styles.css is missing the Governance Second Pilot Decision Audit Pack grid.");
assert(css.includes(".command-governance-second-pilot-decision-audit-pack-evidence"), "styles.css is missing the Governance Second Pilot Decision Audit Pack evidence.");
assert(css.includes(".command-governance-second-pilot-decision-audit-pack-handoff"), "styles.css is missing the Governance Second Pilot Decision Audit Pack handoff.");
assert(css.includes(".command-governance-second-pilot-reuse-activation"), "styles.css is missing the Governance Second Pilot Reuse Activation panel.");
assert(css.includes(".command-second-pilot-reuse-activation-preview"), "styles.css is missing the top-level Governance Second Pilot Reuse Activation preview.");
assert(css.includes(".command-governance-second-pilot-reuse-activation-grid"), "styles.css is missing the Governance Second Pilot Reuse Activation grid.");
assert(css.includes(".command-governance-second-pilot-reuse-activation-surfaces"), "styles.css is missing the Governance Second Pilot Reuse Activation surfaces.");
assert(css.includes(".command-governance-second-pilot-reuse-activation-controls"), "styles.css is missing the Governance Second Pilot Reuse Activation controls.");
assert(css.includes(".command-governance-second-pilot-activation-outcome-watch"), "styles.css is missing the Governance Second Pilot Activation Outcome Watch panel.");
assert(css.includes(".command-second-pilot-activation-outcome-watch-preview"), "styles.css is missing the top-level Governance Second Pilot Activation Outcome Watch preview.");
assert(css.includes(".command-governance-second-pilot-activation-outcome-watch-grid"), "styles.css is missing the Governance Second Pilot Activation Outcome Watch grid.");
assert(css.includes(".command-governance-second-pilot-activation-outcome-watch-signals"), "styles.css is missing the Governance Second Pilot Activation Outcome Watch signals.");
assert(css.includes(".command-governance-second-pilot-activation-outcome-watch-controls"), "styles.css is missing the Governance Second Pilot Activation Outcome Watch controls.");
assert(css.includes(".command-governance-second-pilot-audit-closeout-receipt"), "styles.css is missing the Governance Second Pilot Audit Closeout Receipt panel.");
assert(css.includes(".command-second-pilot-audit-closeout-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Audit Closeout Receipt preview.");
assert(css.includes(".command-governance-second-pilot-audit-closeout-receipt-grid"), "styles.css is missing the Governance Second Pilot Audit Closeout Receipt grid.");
assert(css.includes(".command-governance-second-pilot-audit-closeout-receipt-audit"), "styles.css is missing the Governance Second Pilot Audit Closeout Receipt audit lanes.");
assert(css.includes(".command-governance-second-pilot-audit-closeout-receipt-controls"), "styles.css is missing the Governance Second Pilot Audit Closeout Receipt controls.");
assert(css.includes(".command-governance-second-pilot-launch-readiness-seal"), "styles.css is missing the Governance Second Pilot Launch Readiness Seal panel.");
assert(css.includes(".command-second-pilot-launch-readiness-seal-preview"), "styles.css is missing the top-level Governance Second Pilot Launch Readiness Seal preview.");
assert(css.includes(".command-governance-second-pilot-launch-readiness-seal-grid"), "styles.css is missing the Governance Second Pilot Launch Readiness Seal grid.");
assert(css.includes(".command-governance-second-pilot-launch-readiness-seal-readiness"), "styles.css is missing the Governance Second Pilot Launch Readiness Seal readiness lanes.");
assert(css.includes(".command-governance-second-pilot-launch-readiness-seal-controls"), "styles.css is missing the Governance Second Pilot Launch Readiness Seal controls.");
assert(css.includes(".command-governance-second-pilot-support-readiness-closeout"), "styles.css is missing the Governance Second Pilot Support Readiness Closeout panel.");
assert(css.includes(".command-second-pilot-support-readiness-closeout-preview"), "styles.css is missing the top-level Governance Second Pilot Support Readiness Closeout preview.");
assert(css.includes(".command-governance-second-pilot-support-readiness-closeout-grid"), "styles.css is missing the Governance Second Pilot Support Readiness Closeout grid.");
assert(css.includes(".command-governance-second-pilot-support-readiness-closeout-support"), "styles.css is missing the Governance Second Pilot Support Readiness Closeout support lanes.");
assert(css.includes(".command-governance-second-pilot-support-readiness-closeout-controls"), "styles.css is missing the Governance Second Pilot Support Readiness Closeout controls.");
assert(css.includes(".command-governance-second-pilot-launch-handoff-pack"), "styles.css is missing the Governance Second Pilot Launch Handoff Pack panel.");
assert(css.includes(".command-second-pilot-launch-handoff-pack-preview"), "styles.css is missing the top-level Governance Second Pilot Launch Handoff Pack preview.");
assert(css.includes(".command-governance-second-pilot-launch-handoff-pack-grid"), "styles.css is missing the Governance Second Pilot Launch Handoff Pack grid.");
assert(css.includes(".command-governance-second-pilot-launch-handoff-pack-lanes"), "styles.css is missing the Governance Second Pilot Launch Handoff Pack lanes.");
assert(css.includes(".command-governance-second-pilot-launch-handoff-pack-controls"), "styles.css is missing the Governance Second Pilot Launch Handoff Pack controls.");
assert(css.includes(".command-governance-second-pilot-first-review-bridge"), "styles.css is missing the Governance Second Pilot First Review Bridge panel.");
assert(css.includes(".command-second-pilot-first-review-bridge-preview"), "styles.css is missing the top-level Governance Second Pilot First Review Bridge preview.");
assert(css.includes(".command-governance-second-pilot-first-review-bridge-grid"), "styles.css is missing the Governance Second Pilot First Review Bridge grid.");
assert(css.includes(".command-governance-second-pilot-first-review-bridge-lanes"), "styles.css is missing the Governance Second Pilot First Review Bridge lanes.");
assert(css.includes(".command-governance-second-pilot-first-review-bridge-controls"), "styles.css is missing the Governance Second Pilot First Review Bridge controls.");
assert(css.includes(".command-governance-second-pilot-first-review-outcome-watch"), "styles.css is missing the Governance Second Pilot First Review Outcome Watch panel.");
assert(css.includes(".command-second-pilot-first-review-outcome-watch-preview"), "styles.css is missing the top-level Governance Second Pilot First Review Outcome Watch preview.");
assert(css.includes(".command-governance-second-pilot-first-review-outcome-watch-grid"), "styles.css is missing the Governance Second Pilot First Review Outcome Watch grid.");
assert(css.includes(".command-governance-second-pilot-first-review-outcome-watch-signals"), "styles.css is missing the Governance Second Pilot First Review Outcome Watch signals.");
assert(css.includes(".command-governance-second-pilot-first-review-outcome-watch-controls"), "styles.css is missing the Governance Second Pilot First Review Outcome Watch controls.");
assert(css.includes(".command-governance-second-pilot-review-learning-receipt"), "styles.css is missing the Governance Second Pilot Review Learning Receipt panel.");
assert(css.includes(".command-second-pilot-review-learning-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Review Learning Receipt preview.");
assert(css.includes(".command-governance-second-pilot-review-learning-receipt-grid"), "styles.css is missing the Governance Second Pilot Review Learning Receipt grid.");
assert(css.includes(".command-governance-second-pilot-review-learning-receipt-lanes"), "styles.css is missing the Governance Second Pilot Review Learning Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-review-learning-receipt-controls"), "styles.css is missing the Governance Second Pilot Review Learning Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-decision-receipt"), "styles.css is missing the Governance Second Pilot Expansion Decision Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-decision-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Decision Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-decision-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Decision Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-decision-receipt-options"), "styles.css is missing the Governance Second Pilot Expansion Decision Receipt options.");
assert(css.includes(".command-governance-second-pilot-expansion-decision-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Decision Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-readiness-room"), "styles.css is missing the Governance Second Pilot Expansion Readiness Room panel.");
assert(css.includes(".command-second-pilot-expansion-readiness-room-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Readiness Room preview.");
assert(css.includes(".command-governance-second-pilot-expansion-readiness-room-grid"), "styles.css is missing the Governance Second Pilot Expansion Readiness Room grid.");
assert(css.includes(".command-governance-second-pilot-expansion-readiness-room-gates"), "styles.css is missing the Governance Second Pilot Expansion Readiness Room gates.");
assert(css.includes(".command-governance-second-pilot-expansion-readiness-room-controls"), "styles.css is missing the Governance Second Pilot Expansion Readiness Room controls.");
assert(css.includes(".command-governance-second-pilot-expansion-launch-handoff"), "styles.css is missing the Governance Second Pilot Expansion Launch Handoff panel.");
assert(css.includes(".command-second-pilot-expansion-launch-handoff-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Launch Handoff preview.");
assert(css.includes(".command-governance-second-pilot-expansion-launch-handoff-grid"), "styles.css is missing the Governance Second Pilot Expansion Launch Handoff grid.");
assert(css.includes(".command-governance-second-pilot-expansion-launch-handoff-lanes"), "styles.css is missing the Governance Second Pilot Expansion Launch Handoff lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-launch-handoff-controls"), "styles.css is missing the Governance Second Pilot Expansion Launch Handoff controls.");
assert(css.includes(".command-governance-second-pilot-expansion-outcome-watch"), "styles.css is missing the Governance Second Pilot Expansion Outcome Watch panel.");
assert(css.includes(".command-second-pilot-expansion-outcome-watch-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Outcome Watch preview.");
assert(css.includes(".command-governance-second-pilot-expansion-outcome-watch-grid"), "styles.css is missing the Governance Second Pilot Expansion Outcome Watch grid.");
assert(css.includes(".command-governance-second-pilot-expansion-outcome-watch-signals"), "styles.css is missing the Governance Second Pilot Expansion Outcome Watch signals.");
assert(css.includes(".command-governance-second-pilot-expansion-outcome-watch-controls"), "styles.css is missing the Governance Second Pilot Expansion Outcome Watch controls.");
assert(css.includes(".command-governance-second-pilot-expansion-learning-handoff"), "styles.css is missing the Governance Second Pilot Expansion Learning Handoff panel.");
assert(css.includes(".command-second-pilot-expansion-learning-handoff-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Learning Handoff preview.");
assert(css.includes(".command-governance-second-pilot-expansion-learning-handoff-grid"), "styles.css is missing the Governance Second Pilot Expansion Learning Handoff grid.");
assert(css.includes(".command-governance-second-pilot-expansion-learning-handoff-lanes"), "styles.css is missing the Governance Second Pilot Expansion Learning Handoff lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-learning-handoff-controls"), "styles.css is missing the Governance Second Pilot Expansion Learning Handoff controls.");
assert(css.includes(".command-governance-second-pilot-expansion-support-receipt"), "styles.css is missing the Governance Second Pilot Expansion Support Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-support-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Support Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-support-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Support Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-support-receipt-lanes"), "styles.css is missing the Governance Second Pilot Expansion Support Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-support-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Support Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-gate"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Gate panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-gate-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Gate preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-gate-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Gate grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-gate-checks"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Gate checks.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-gate-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Gate controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-decision-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Decision Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-decision-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Decision Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-decision-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Decision Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-decision-receipt-evidence"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Decision Receipt evidence.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-decision-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Decision Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-room"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Room panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-release-room-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Release Room preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-room-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Room grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-room-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Room lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-room-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Room controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-outcome-watch"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Outcome Watch panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-outcome-watch-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Outcome Watch preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-outcome-watch-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Outcome Watch grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-outcome-watch-signals"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Outcome Watch signals.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-outcome-watch-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Outcome Watch controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-learning-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-learning-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Learning Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-learning-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-learning-receipt-learning"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Receipt learning lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-learning-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-readiness-gate"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Readiness Gate panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-market-readiness-gate-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Market Readiness Gate preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-readiness-gate-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Readiness Gate grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-readiness-gate-readiness"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Readiness Gate readiness lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-readiness-gate-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Readiness Gate controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-readiness-ledger"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch-Readiness Ledger panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-launch-readiness-ledger-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Launch-Readiness Ledger preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-readiness-ledger-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch-Readiness Ledger grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-readiness-ledger-proof"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch-Readiness Ledger proof lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-readiness-ledger-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch-Readiness Ledger controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-expansion-council"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Expansion Council panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-expansion-council-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Expansion Council preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-expansion-council-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Expansion Council grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-expansion-council-readiness"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Expansion Council readiness lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-expansion-council-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Expansion Council controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-launch-room"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Launch Room panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-market-launch-room-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Market Launch Room preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-launch-room-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Launch Room grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-launch-room-launch"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Launch Room launch lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-launch-room-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Launch Room controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-buyer-launch-pack"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Buyer Launch Pack panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-buyer-launch-pack-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Buyer Launch Pack preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-buyer-launch-pack-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Buyer Launch Pack grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-buyer-launch-pack-pack"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Buyer Launch Pack lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-buyer-launch-pack-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Buyer Launch Pack controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-council-minutes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Council Minutes panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-council-minutes-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Council Minutes preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-council-minutes-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Council Minutes grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-council-minutes-minutes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Council Minutes lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-council-minutes-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Council Minutes controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-handoff-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Handoff Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-receipt-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-buyer-response-watch"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Buyer Response Watch panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-buyer-response-watch-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Buyer Response Watch preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-buyer-response-watch-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Buyer Response Watch grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-buyer-response-watch-watch"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Buyer Response Watch lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-buyer-response-watch-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Buyer Response Watch controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-minutes-approval-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Minutes Approval Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-minutes-approval-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Minutes Approval Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-minutes-approval-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Minutes Approval Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-minutes-approval-receipt-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Minutes Approval Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-minutes-approval-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Minutes Approval Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-outcome-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Outcome Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-handoff-outcome-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Handoff Outcome Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-outcome-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Outcome Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-outcome-receipt-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Outcome Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-outcome-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Outcome Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-response-learning-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Response Learning Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-market-response-learning-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Market Response Learning Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-response-learning-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Response Learning Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-response-learning-receipt-learning"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Response Learning Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-response-learning-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Response Learning Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-approval-outcome-monitor"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Approval Outcome Monitor panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-approval-outcome-monitor-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Approval Outcome Monitor preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-approval-outcome-monitor-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Approval Outcome Monitor grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-approval-outcome-monitor-signals"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Approval Outcome Monitor signal lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-approval-outcome-monitor-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Approval Outcome Monitor controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-approval-closeout-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Approval Closeout Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-approval-closeout-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Approval Closeout Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-approval-closeout-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Approval Closeout Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-approval-closeout-receipt-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Approval Closeout Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-approval-closeout-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Approval Closeout Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-action-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Action Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-next-market-action-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Next-Market Action Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-action-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Action Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-action-receipt-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Action Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-action-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Action Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-learning-reuse-gate"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Learning Reuse Gate panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-market-learning-reuse-gate-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Market Learning Reuse Gate preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-learning-reuse-gate-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Learning Reuse Gate grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-learning-reuse-gate-gate"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Learning Reuse Gate gate rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-learning-reuse-gate-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Learning Reuse Gate controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-closeout-archive"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Closeout Archive panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-closeout-archive-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Closeout Archive preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-closeout-archive-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Closeout Archive grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-closeout-archive-archive"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Closeout Archive archive rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-closeout-archive-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Closeout Archive controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-outcome-watch"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Outcome Watch panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-next-market-outcome-watch-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Next-Market Outcome Watch preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-outcome-watch-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Outcome Watch grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-outcome-watch-watch"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Outcome Watch watch rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-outcome-watch-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Outcome Watch controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-reuse-activation-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Reuse Activation Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-market-reuse-activation-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Market Reuse Activation Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-reuse-activation-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Reuse Activation Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-reuse-activation-receipt-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Reuse Activation Receipt rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-reuse-activation-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Reuse Activation Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-archive-retrieval-drill"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Archive Retrieval Drill panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-archive-retrieval-drill-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Archive Retrieval Drill preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-archive-retrieval-drill-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Archive Retrieval Drill grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-archive-retrieval-drill-drill"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Archive Retrieval Drill rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-archive-retrieval-drill-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Archive Retrieval Drill controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-outcome-evidence-pack"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Outcome Evidence Pack panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-outcome-evidence-pack-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Outcome Evidence Pack preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-outcome-evidence-pack-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Outcome Evidence Pack grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-outcome-evidence-pack-evidence"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Outcome Evidence Pack rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-outcome-evidence-pack-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Outcome Evidence Pack controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-activation-rollback-drill"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Activation Rollback Drill panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-activation-rollback-drill-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Activation Rollback Drill preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-activation-rollback-drill-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Activation Rollback Drill grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-activation-rollback-drill-rollback"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Activation Rollback Drill rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-activation-rollback-drill-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Activation Rollback Drill controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-retrieval-evidence-handoff"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Retrieval Evidence Handoff panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-retrieval-evidence-handoff-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Retrieval Evidence Handoff preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-retrieval-evidence-handoff-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Retrieval Evidence Handoff grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-retrieval-evidence-handoff-handoff"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Retrieval Evidence Handoff rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-retrieval-evidence-handoff-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Retrieval Evidence Handoff controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-management-receiver-rehearsal"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Management Receiver Rehearsal panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-management-receiver-rehearsal-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Management Receiver Rehearsal preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-management-receiver-rehearsal-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Management Receiver Rehearsal grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-management-receiver-rehearsal-rehearsal"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Management Receiver Rehearsal rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-management-receiver-rehearsal-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Management Receiver Rehearsal controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-rollback-outcome-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Rollback Outcome Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-rollback-outcome-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Rollback Outcome Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-rollback-outcome-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Rollback Outcome Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-rollback-outcome-receipt-outcome"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Rollback Outcome Receipt rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-rollback-outcome-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Rollback Outcome Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-response-watch"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Response Watch panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-handoff-response-watch-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Handoff Response Watch preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-response-watch-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Response Watch grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-response-watch-watch"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Response Watch rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-response-watch-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Response Watch controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-receiver-acceptance-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Receiver Acceptance Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-receiver-acceptance-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Receiver Acceptance Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-receiver-acceptance-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Receiver Acceptance Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-receiver-acceptance-receipt-outcome"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Receiver Acceptance Receipt outcome rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-receiver-acceptance-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Receiver Acceptance Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-rollback-learning-reuse-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Rollback Learning Reuse Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-rollback-learning-reuse-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Rollback Learning Reuse Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-rollback-learning-reuse-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Rollback Learning Reuse Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-rollback-learning-reuse-receipt-outcome"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Rollback Learning Reuse Receipt outcome rows.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-rollback-learning-reuse-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Rollback Learning Reuse Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-response-repair-queue"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Response Repair Queue panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-response-repair-queue-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Response Repair Queue preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-response-repair-queue-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Response Repair Queue grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-response-repair-queue-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Response Repair Queue lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-response-repair-queue-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Response Repair Queue controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-repair-desk"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Repair Desk panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-acceptance-repair-desk-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Acceptance Repair Desk preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-repair-desk-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Repair Desk grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-repair-desk-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Repair Desk lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-repair-desk-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Repair Desk controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-reuse-approval-lane"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Reuse Approval Lane panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-reuse-approval-lane-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Reuse Approval Lane preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-reuse-approval-lane-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Reuse Approval Lane grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-reuse-approval-lane-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Reuse Approval Lane lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-reuse-approval-lane-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Reuse Approval Lane controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-acceptance-recovery-board"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Acceptance Recovery Board panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-launch-acceptance-recovery-board-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Acceptance Recovery Board preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-acceptance-recovery-board-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Acceptance Recovery Board grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-acceptance-recovery-board-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Acceptance Recovery Board lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-acceptance-recovery-board-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Acceptance Recovery Board controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-handoff-acceptance-passport"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Handoff Acceptance Passport panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-market-handoff-acceptance-passport-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Market Handoff Acceptance Passport preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-handoff-acceptance-passport-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Handoff Acceptance Passport grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-handoff-acceptance-passport-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Handoff Acceptance Passport lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-handoff-acceptance-passport-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Handoff Acceptance Passport controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-release-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-acceptance-release-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Acceptance Release Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-release-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-release-receipt-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-release-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-release-audit-room"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Audit Room panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-acceptance-release-audit-room-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Acceptance Release Audit Room preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-release-audit-room-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Audit Room grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-release-audit-room-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Audit Room lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-acceptance-release-audit-room-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Acceptance Release Audit Room controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-reuse-outcome-watch"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Reuse Outcome Watch panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-handoff-reuse-outcome-watch-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Handoff Reuse Outcome Watch preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-reuse-outcome-watch-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Reuse Outcome Watch grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-reuse-outcome-watch-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Reuse Outcome Watch lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-handoff-reuse-outcome-watch-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Handoff Reuse Outcome Watch controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-decision-brief"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Decision Brief panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-release-decision-brief-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Release Decision Brief preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-decision-brief-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Decision Brief grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-decision-brief-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Decision Brief lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-decision-brief-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Decision Brief controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-audit-outcome-release-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Audit Outcome Release Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-audit-outcome-release-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Audit Outcome Release Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-audit-outcome-release-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Audit Outcome Release Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-audit-outcome-release-receipt-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Audit Outcome Release Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-audit-outcome-release-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Audit Outcome Release Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-release-loop"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Release Loop panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-next-market-release-loop-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Next-Market Release Loop preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-release-loop-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Release Loop grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-release-loop-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Release Loop lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-next-market-release-loop-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Next-Market Release Loop controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-decision-archive"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Decision Archive panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-decision-archive-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Decision Archive preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-decision-archive-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Decision Archive grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-decision-archive-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Decision Archive lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-decision-archive-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Decision Archive controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-receipt-learning-loop"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Receipt Learning Loop panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-receipt-learning-loop-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Receipt Learning Loop preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-receipt-learning-loop-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Receipt Learning Loop grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-receipt-learning-loop-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Receipt Learning Loop lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-receipt-learning-loop-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Receipt Learning Loop controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-proof-handoff"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Proof Handoff panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-market-proof-handoff-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Market Proof Handoff preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-proof-handoff-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Proof Handoff grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-proof-handoff-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Proof Handoff lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-market-proof-handoff-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Market Proof Handoff controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-archive-review-room"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Archive Review Room panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-archive-review-room-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Archive Review Room preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-archive-review-room-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Archive Review Room grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-archive-review-room-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Archive Review Room lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-archive-review-room-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Archive Review Room controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-learning-console"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Console panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-learning-console-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Learning Console preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-learning-console-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Console grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-learning-console-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Console lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-learning-console-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Console controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-sponsor-launch-gate"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Sponsor Launch Gate panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-sponsor-launch-gate-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Sponsor Launch Gate preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-sponsor-launch-gate-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Sponsor Launch Gate grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-sponsor-launch-gate-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Sponsor Launch Gate lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-sponsor-launch-gate-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Sponsor Launch Gate controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-council"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Council panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-release-council-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Release Council preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-council-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Council grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-council-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Council lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-release-council-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Release Council controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-publication-seal"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Publication Seal panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-publication-seal-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Publication Seal preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-publication-seal-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Publication Seal grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-publication-seal-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Publication Seal lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-publication-seal-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Publication Seal controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-minutes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Minutes panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-launch-minutes-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Minutes preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-minutes-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Minutes grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-minutes-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Minutes lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-minutes-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Minutes controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-outcome-watch"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Outcome Watch panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-launch-outcome-watch-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Outcome Watch preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-outcome-watch-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Outcome Watch grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-outcome-watch-signals"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Outcome Watch signals.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-outcome-watch-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Outcome Watch controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-learning-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Learning Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-launch-learning-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Learning Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-learning-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Learning Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-learning-receipt-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Learning Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-learning-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Learning Receipt controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-closeout-archive"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Closeout Archive panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-launch-closeout-archive-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Closeout Archive preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-closeout-archive-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Closeout Archive grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-closeout-archive-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Closeout Archive lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-closeout-archive-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Closeout Archive controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-reuse-gate"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Reuse Gate panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-launch-reuse-gate-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Launch Reuse Gate preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-reuse-gate-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Reuse Gate grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-reuse-gate-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Reuse Gate lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-reuse-gate-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Launch Reuse Gate controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-learning-release-gate"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Release Gate panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-launch-learning-release-gate-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Learning Release Gate preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-learning-release-gate-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Release Gate grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-learning-release-gate-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Release Gate lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-learning-release-gate-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Learning Release Gate controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-retrieval-drill"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Retrieval Drill panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-launch-retrieval-drill-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Retrieval Drill preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-retrieval-drill-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Retrieval Drill grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-retrieval-drill-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Retrieval Drill lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-retrieval-drill-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Retrieval Drill controls.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-reuse-receipt"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Reuse Receipt panel.");
assert(css.includes(".command-second-pilot-expansion-wider-launch-launch-reuse-receipt-preview"), "styles.css is missing the top-level Governance Second Pilot Expansion Wider Launch Reuse Receipt preview.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-reuse-receipt-grid"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Reuse Receipt grid.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-reuse-receipt-lanes"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Reuse Receipt lanes.");
assert(css.includes(".command-governance-second-pilot-expansion-wider-launch-launch-reuse-receipt-controls"), "styles.css is missing the Governance Second Pilot Expansion Wider Launch Reuse Receipt controls.");
assert(css.includes(".command-ten-build-release-train"), "styles.css is missing the Ten-Build Release Train panel.");
assert(css.includes(".command-ten-build-release-train-steps"), "styles.css is missing the Ten-Build Release Train steps.");
assert(css.includes(".command-ten-build-release-train-controls"), "styles.css is missing the Ten-Build Release Train controls.");
assert(css.includes(".command-customer-launch-flywheel"), "styles.css is missing the Customer Launch Flywheel panel.");
assert(css.includes(".command-customer-launch-flywheel-steps"), "styles.css is missing the Customer Launch Flywheel steps.");
assert(css.includes(".command-customer-launch-flywheel-controls"), "styles.css is missing the Customer Launch Flywheel controls.");
assert(css.includes(".command-customer-success-center"), "styles.css is missing the Customer Success Command Center panel.");
assert(css.includes(".command-customer-success-center-steps"), "styles.css is missing the Customer Success Command Center steps.");
assert(css.includes(".command-customer-success-center-controls"), "styles.css is missing the Customer Success Command Center controls.");
assert(css.includes(".command-live-pilot-control-room"), "styles.css is missing the Live Pilot Control Room panel.");
assert(css.includes(".command-live-pilot-control-room-steps"), "styles.css is missing the Live Pilot Control Room steps.");
assert(css.includes(".command-live-pilot-control-room-controls"), "styles.css is missing the Live Pilot Control Room controls.");
assert(css.includes(".command-first-live-tenant-launch-room"), "styles.css is missing the First Live Tenant Launch Room panel.");
assert(css.includes(".command-first-live-tenant-launch-room-steps"), "styles.css is missing the First Live Tenant Launch Room steps.");
assert(css.includes(".command-first-live-tenant-launch-room-controls"), "styles.css is missing the First Live Tenant Launch Room controls.");
assert(css.includes(".command-live-tenant-learning-control-room"), "styles.css is missing the Live Tenant Learning Control Room panel.");
assert(css.includes(".command-live-tenant-learning-control-room-steps"), "styles.css is missing the Live Tenant Learning Control Room steps.");
assert(css.includes(".command-live-tenant-learning-control-room-controls"), "styles.css is missing the Live Tenant Learning Control Room controls.");
assert(css.includes(".command-second-tenant-readiness-control-room"), "styles.css is missing the Second Tenant Readiness Control Room panel.");
assert(css.includes(".command-second-tenant-readiness-control-room-steps"), "styles.css is missing the Second Tenant Readiness Control Room steps.");
assert(css.includes(".command-second-tenant-readiness-control-room-controls"), "styles.css is missing the Second Tenant Readiness Control Room controls.");
assert(css.includes(".command-multi-tenant-launch-control-room"), "styles.css is missing the Multi-Tenant Launch Control Room panel.");
assert(css.includes(".command-multi-tenant-launch-control-room-steps"), "styles.css is missing the Multi-Tenant Launch Control Room steps.");
assert(css.includes(".command-multi-tenant-launch-control-room-controls"), "styles.css is missing the Multi-Tenant Launch Control Room controls.");
assert(css.includes(".command-production-pilot-control-room"), "styles.css is missing the Production Pilot Control Room panel.");
assert(css.includes(".command-production-pilot-control-room-steps"), "styles.css is missing the Production Pilot Control Room steps.");
assert(css.includes(".command-production-pilot-control-room-controls"), "styles.css is missing the Production Pilot Control Room controls.");
assert(css.includes(".command-first-launch-go-no-go-room"), "styles.css is missing the First Launch Go/No-Go Room panel.");
assert(css.includes(".command-first-launch-go-no-go-room-steps"), "styles.css is missing the First Launch Go/No-Go Room steps.");
assert(css.includes(".command-first-launch-go-no-go-room-controls"), "styles.css is missing the First Launch Go/No-Go Room controls.");
assert(css.includes(".command-live-pilot-operating-loop"), "styles.css is missing the Live Pilot Operating Loop panel.");
assert(css.includes(".command-live-pilot-operating-loop-steps"), "styles.css is missing the Live Pilot Operating Loop steps.");
assert(css.includes(".command-live-pilot-operating-loop-controls"), "styles.css is missing the Live Pilot Operating Loop controls.");
assert(css.includes(".command-production-saas-readiness-control-room"), "styles.css is missing the Production SaaS Readiness Control Room panel.");
assert(css.includes(".command-production-saas-readiness-control-room-steps"), "styles.css is missing the Production SaaS Readiness Control Room steps.");
assert(css.includes(".command-production-saas-readiness-control-room-controls"), "styles.css is missing the Production SaaS Readiness Control Room controls.");
assert(css.includes(".command-saas-tenant-scale-control-room"), "styles.css is missing the SaaS Tenant Scale Control Room panel.");
assert(css.includes(".command-saas-tenant-scale-control-room-steps"), "styles.css is missing the SaaS Tenant Scale Control Room steps.");
assert(css.includes(".command-saas-tenant-scale-control-room-controls"), "styles.css is missing the SaaS Tenant Scale Control Room controls.");
assert(css.includes(".command-customer-success-scale-nerve-center"), "styles.css is missing the Customer Success Scale Nerve Center panel.");
assert(css.includes(".command-customer-success-scale-nerve-center-steps"), "styles.css is missing the Customer Success Scale Nerve Center steps.");
assert(css.includes(".command-customer-success-scale-nerve-center-controls"), "styles.css is missing the Customer Success Scale Nerve Center controls.");
assert(css.includes(".command-customer-network-learning-council"), "styles.css is missing the Customer Network Learning Council panel.");
assert(css.includes(".command-customer-network-learning-council-grid"), "styles.css is missing the Customer Network Learning Council guardrail grid.");
assert(css.includes(".command-customer-network-learning-council-stages"), "styles.css is missing the Customer Network Learning Council stages.");
assert(css.includes(".command-customer-network-learning-council-playbooks"), "styles.css is missing the Customer Network Learning Council playbooks.");
assert(css.includes(".command-enterprise-control-plane-blueprint"), "styles.css is missing the Enterprise Control Plane Blueprint panel.");
assert(css.includes(".command-enterprise-control-plane-blueprint-grid"), "styles.css is missing the Enterprise Control Plane Blueprint control grid.");
assert(css.includes(".command-enterprise-control-plane-blueprint-stages"), "styles.css is missing the Enterprise Control Plane Blueprint stages.");
assert(css.includes(".command-enterprise-control-plane-blueprint-gates"), "styles.css is missing the Enterprise Control Plane Blueprint gates.");
assert(css.includes(".command-role-based-home-console"), "styles.css is missing the Role-Based Home Console panel.");
assert(css.includes(".command-role-based-home-console-grid"), "styles.css is missing the Role-Based Home Console control grid.");
assert(css.includes(".command-role-based-home-console-roles"), "styles.css is missing the Role-Based Home Console roles.");
assert(css.includes(".command-role-based-home-console-flow"), "styles.css is missing the Role-Based Home Console flow.");
assert(css.includes(".command-customer-learning-sandbox"), "styles.css is missing the Customer Learning Sandbox panel.");
assert(css.includes(".command-customer-learning-sandbox-grid"), "styles.css is missing the Customer Learning Sandbox control grid.");
assert(css.includes(".command-customer-learning-sandbox-scenarios"), "styles.css is missing the Customer Learning Sandbox scenarios.");
assert(css.includes(".command-customer-learning-sandbox-gates"), "styles.css is missing the Customer Learning Sandbox gates.");
assert(css.includes(".command-private-backend-issue-wave"), "styles.css is missing the Private Backend Issue Wave panel.");
assert(css.includes(".command-private-backend-issue-wave-grid"), "styles.css is missing the Private Backend Issue Wave control grid.");
assert(css.includes(".command-private-backend-issue-wave-issues"), "styles.css is missing the Private Backend Issue Wave issues.");
assert(css.includes(".command-private-backend-issue-wave-gates"), "styles.css is missing the Private Backend Issue Wave gates.");
assert(css.includes(".command-role-access-template-pack"), "styles.css is missing the Role Access Template Pack panel.");
assert(css.includes(".command-role-access-template-pack-grid"), "styles.css is missing the Role Access Template Pack control grid.");
assert(css.includes(".command-role-access-template-pack-templates"), "styles.css is missing the Role Access Template Pack templates.");
assert(css.includes(".command-role-access-template-pack-rules"), "styles.css is missing the Role Access Template Pack rules.");
assert(css.includes(".command-sandbox-graduation-gate"), "styles.css is missing the Sandbox Graduation Gate panel.");
assert(css.includes(".command-sandbox-graduation-gate-grid"), "styles.css is missing the Sandbox Graduation Gate control grid.");
assert(css.includes(".command-sandbox-graduation-gate-lanes"), "styles.css is missing the Sandbox Graduation Gate lanes.");
assert(css.includes(".command-sandbox-graduation-gate-candidates"), "styles.css is missing the Sandbox Graduation Gate candidates.");
assert(css.includes(".command-sandbox-graduation-gate-receipts"), "styles.css is missing the Sandbox Graduation Gate receipts.");
assert(css.includes(".command-staging-proof-sprint-board"), "styles.css is missing the Staging Proof Sprint Board panel.");
assert(css.includes(".command-staging-proof-sprint-board-grid"), "styles.css is missing the Staging Proof Sprint Board control grid.");
assert(css.includes(".command-staging-proof-sprint-board-lanes"), "styles.css is missing the Staging Proof Sprint Board lanes.");
assert(css.includes(".command-staging-proof-sprint-board-checks"), "styles.css is missing the Staging Proof Sprint Board checks.");
assert(css.includes(".command-staging-proof-sprint-board-receipts"), "styles.css is missing the Staging Proof Sprint Board receipts.");
assert(css.includes(".command-tenant-invite-workflow"), "styles.css is missing the Tenant Invite Workflow panel.");
assert(css.includes(".command-tenant-invite-workflow-grid"), "styles.css is missing the Tenant Invite Workflow control grid.");
assert(css.includes(".command-tenant-invite-workflow-lanes"), "styles.css is missing the Tenant Invite Workflow lanes.");
assert(css.includes(".command-tenant-invite-workflow-invites"), "styles.css is missing the Tenant Invite Workflow invite cards.");
assert(css.includes(".command-tenant-invite-workflow-receipts"), "styles.css is missing the Tenant Invite Workflow receipts.");
assert(css.includes(".command-learning-rollback-console"), "styles.css is missing the Learning Rollback Console panel.");
assert(css.includes(".command-learning-rollback-console-grid"), "styles.css is missing the Learning Rollback Console control grid.");
assert(css.includes(".command-learning-rollback-console-lanes"), "styles.css is missing the Learning Rollback Console lanes.");
assert(css.includes(".command-learning-rollback-console-guidance"), "styles.css is missing the Learning Rollback Console guidance watches.");
assert(css.includes(".command-learning-rollback-console-receipts"), "styles.css is missing the Learning Rollback Console receipts.");
assert(css.includes(".command-pilot-signoff-evidence-pack"), "styles.css is missing the Pilot Signoff Evidence Pack panel.");
assert(css.includes(".command-pilot-signoff-evidence-pack-grid"), "styles.css is missing the Pilot Signoff Evidence Pack control grid.");
assert(css.includes(".command-pilot-signoff-evidence-pack-lanes"), "styles.css is missing the Pilot Signoff Evidence Pack lanes.");
assert(css.includes(".command-pilot-signoff-evidence-pack-signoffs"), "styles.css is missing the Pilot Signoff Evidence Pack signoffs.");
assert(css.includes(".command-pilot-signoff-evidence-pack-receipts"), "styles.css is missing the Pilot Signoff Evidence Pack receipts.");
assert(css.includes(".command-first-tenant-admin-console"), "styles.css is missing the First Tenant Admin Console panel.");
assert(css.includes(".command-first-tenant-admin-console-grid"), "styles.css is missing the First Tenant Admin Console control grid.");
assert(css.includes(".command-first-tenant-admin-console-lanes"), "styles.css is missing the First Tenant Admin Console lanes.");
assert(css.includes(".command-first-tenant-admin-console-admin-cards"), "styles.css is missing the First Tenant Admin Console admin cards.");
assert(css.includes(".command-first-tenant-admin-console-receipts"), "styles.css is missing the First Tenant Admin Console receipts.");
assert(css.includes(".command-live-learning-safety-monitor"), "styles.css is missing the Live Learning Safety Monitor panel.");
assert(css.includes(".command-live-learning-safety-monitor-grid"), "styles.css is missing the Live Learning Safety Monitor control grid.");
assert(css.includes(".command-live-learning-safety-monitor-lanes"), "styles.css is missing the Live Learning Safety Monitor lanes.");
assert(css.includes(".command-live-learning-safety-monitor-monitors"), "styles.css is missing the Live Learning Safety Monitor cards.");
assert(css.includes(".command-live-learning-safety-monitor-receipts"), "styles.css is missing the Live Learning Safety Monitor receipts.");
assert(css.includes(".command-pilot-launch-decision-room"), "styles.css is missing the Pilot Launch Decision Room panel.");
assert(css.includes(".command-pilot-launch-decision-room-grid"), "styles.css is missing the Pilot Launch Decision Room control grid.");
assert(css.includes(".command-pilot-launch-decision-room-lanes"), "styles.css is missing the Pilot Launch Decision Room lanes.");
assert(css.includes(".command-pilot-launch-decision-room-decisions"), "styles.css is missing the Pilot Launch Decision Room decision cards.");
assert(css.includes(".command-pilot-launch-decision-room-receipts"), "styles.css is missing the Pilot Launch Decision Room receipts.");
assert(css.includes(".command-tenant-launch-day-runbook"), "styles.css is missing the Tenant Launch Day Runbook panel.");
assert(css.includes(".command-tenant-launch-day-runbook-grid"), "styles.css is missing the Tenant Launch Day Runbook control grid.");
assert(css.includes(".command-tenant-launch-day-runbook-lanes"), "styles.css is missing the Tenant Launch Day Runbook lanes.");
assert(css.includes(".command-tenant-launch-day-runbook-steps"), "styles.css is missing the Tenant Launch Day Runbook steps.");
assert(css.includes(".command-tenant-launch-day-runbook-receipts"), "styles.css is missing the Tenant Launch Day Runbook receipts.");
assert(css.includes(".command-learning-release-approval-room"), "styles.css is missing the Learning Release Approval Room panel.");
assert(css.includes(".command-learning-release-approval-room-grid"), "styles.css is missing the Learning Release Approval Room control grid.");
assert(css.includes(".command-learning-release-approval-room-lanes"), "styles.css is missing the Learning Release Approval Room lanes.");
assert(css.includes(".command-learning-release-approval-room-approvals"), "styles.css is missing the Learning Release Approval Room approvals.");
assert(css.includes(".command-learning-release-approval-room-receipts"), "styles.css is missing the Learning Release Approval Room receipts.");
assert(css.includes(".command-first-pilot-success-pulse"), "styles.css is missing the First Pilot Success Pulse panel.");
assert(css.includes(".command-first-pilot-success-pulse-grid"), "styles.css is missing the First Pilot Success Pulse control grid.");
assert(css.includes(".command-first-pilot-success-pulse-pulses"), "styles.css is missing the First Pilot Success Pulse lanes.");
assert(css.includes(".command-first-pilot-success-pulse-outcomes"), "styles.css is missing the First Pilot Success Pulse outcomes.");
assert(css.includes(".command-first-pilot-success-pulse-receipts"), "styles.css is missing the First Pilot Success Pulse receipts.");
assert(css.includes(".command-tenant-day-one-evidence-export"), "styles.css is missing the Tenant Day-One Evidence Export panel.");
assert(css.includes(".command-tenant-day-one-evidence-export-grid"), "styles.css is missing the Tenant Day-One Evidence Export control grid.");
assert(css.includes(".command-tenant-day-one-evidence-export-lanes"), "styles.css is missing the Tenant Day-One Evidence Export lanes.");
assert(css.includes(".command-tenant-day-one-evidence-export-cards"), "styles.css is missing the Tenant Day-One Evidence Export cards.");
assert(css.includes(".command-tenant-day-one-evidence-export-receipts"), "styles.css is missing the Tenant Day-One Evidence Export receipts.");
assert(css.includes(".command-calm-ux-flow"), "styles.css is missing the Calm UX Flow panel.");
assert(css.includes(".command-calm-ux-steps"), "styles.css is missing the Calm UX Flow steps.");
assert(css.includes(".command-intelligence-archive-fold"), "styles.css is missing the folded AI intelligence archive.");
assert(css.includes(".command-daily-flow"), "styles.css is missing the v700 daily-flow band.");
assert(css.includes(".command-daily-flow-rail"), "styles.css is missing the v700 daily-flow rail.");
assert(css.includes("v700 calm layout polish"), "styles.css is missing the v700 topbar polish block.");
assert(css.includes("v701 room rhythm polish"), "styles.css is missing the v701 room rhythm polish block.");
assert(css.includes(".tracker-layout"), "styles.css is missing tracker layout styling.");
assert(css.includes(".workspace-header"), "styles.css is missing workspace header styling.");
assert(css.includes(".build-launch-roadmap"), "styles.css is missing the Build Phase Launch Roadmap panel.");
assert(css.includes(".build-launch-stage-grid"), "styles.css is missing the Build Phase Launch Roadmap stage grid.");
assert(css.includes(".build-launch-gate-list"), "styles.css is missing the Build Phase Launch Roadmap gate list.");

const closedLoopStart = app.indexOf("function renderCommandClosedLoopLearningControlRoom");
const closedLoopEnd = app.indexOf("function renderCommandLearningFlywheelEvidenceBoard", closedLoopStart);
const closedLoopBlock = closedLoopStart >= 0 && closedLoopEnd > closedLoopStart ? app.slice(closedLoopStart, closedLoopEnd) : "";
assert(
  closedLoopBlock.includes("const highValueSignals = signals.filter((item) => item.highValue).length;"),
  "Closed-Loop Learning Control Room is missing its high-value signal guard.",
);

const flywheelStart = app.indexOf("function renderCommandLearningFlywheelEvidenceBoard");
const flywheelEnd = app.indexOf("function renderCommandSerenityExperimentPrioritizer", flywheelStart);
const flywheelBlock = flywheelStart >= 0 && flywheelEnd > flywheelStart ? app.slice(flywheelStart, flywheelEnd) : "";
assert(
  flywheelBlock.includes("const highValueSignals = signals.filter((item) => item.highValue).length;"),
  "Learning Flywheel Evidence Board is missing its high-value signal guard.",
);

assert(css.includes(".command-serenity-handrail"), "styles.css is missing Serenity Handrail styles.");
assert(css.includes(".command-continuity-guard"), "styles.css is missing Continuity Guard styles.");
assert(css.includes(".command-world-demo-script"), "styles.css is missing World Demo Script styles.");
assert(css.includes(".command-pilot-close-packet"), "styles.css is missing Pilot Close Packet styles.");
assert(css.includes(".command-pilot-launch-board"), "styles.css is missing Pilot Launch Board styles.");
assert(css.includes(".command-pilot-story-fold"), "styles.css is missing Pilot Story Fold styles.");
assert(css.includes(".command-memory-seed"), "styles.css is missing Outcome Memory Seed styles.");
assert(css.includes(".command-learning-approval-lane"), "styles.css is missing Learning Approval Lane styles.");
assert(css.includes(".command-learning-release-receipt"), "styles.css is missing Learning Release Receipt styles.");
assert(css.includes(".command-learning-review-cue"), "styles.css is missing Learning Review Cue styles.");
assert(css.includes(".command-evidence-confidence-lens"), "styles.css is missing Evidence Confidence Lens styles.");
assert(css.includes(".command-confidence-history-ribbon"), "styles.css is missing Confidence History Ribbon styles.");
assert(css.includes(".command-observation-outcome-slot"), "styles.css is missing Observation Outcome Slot styles.");
assert(css.includes(".command-outcome-proof-cue"), "styles.css is missing Outcome Proof Attachment Cue styles.");
assert(css.includes(".command-proof-review-gate"), "styles.css is missing Proof Review Decision Gate styles.");
assert(css.includes(".command-learning-loop-board"), "styles.css is missing Learning Loop Board styles.");
assert(css.includes(".command-outcome-feedback-engine"), "styles.css is missing Outcome Feedback Engine styles.");
assert(css.includes(".command-adaptive-policy-simulator"), "styles.css is missing Adaptive Policy Simulator styles.");
assert(css.includes(".command-tenant-learning-firewall"), "styles.css is missing Tenant Learning Firewall styles.");
assert(css.includes(".command-federated-trust-ledger"), "styles.css is missing Federated Pattern Trust Ledger styles.");
assert(css.includes(".command-network-shadow-replay"), "styles.css is missing Network Influence Shadow Replay styles.");
assert(css.includes(".command-tenant-influence-switchboard"), "styles.css is missing Tenant Influence Activation Switchboard styles.");
assert(css.includes(".command-activation-outcome-learner"), "styles.css is missing Activation Outcome Learner styles.");
assert(css.includes(".command-network-benefit-router"), "styles.css is missing Network Benefit Router styles.");
assert(css.includes(".command-network-reciprocity-ledger"), "styles.css is missing Network Reciprocity Ledger styles.");
assert(css.includes(".command-network-dividend-allocator"), "styles.css is missing Network Learning Dividend Allocator styles.");
assert(css.includes(".command-network-outcome-verifier"), "styles.css is missing Network Outcome Dividend Verifier styles.");
assert(css.includes(".command-network-policy-governor"), "styles.css is missing Network Reinforcement Policy Governor styles.");
assert(css.includes(".command-network-drift-sentinel"), "styles.css is missing Network Reinforcement Drift Sentinel styles.");
assert(css.includes(".command-network-retune-orchestrator"), "styles.css is missing Network Retune Experiment Orchestrator styles.");
assert(css.includes(".command-network-retune-outcome-learner"), "styles.css is missing Network Retune Outcome Learner styles.");
assert(css.includes(".command-network-safety-council"), "styles.css is missing Network Learning Safety Council styles.");
assert(css.includes(".command-network-license-gate"), "styles.css is missing Network Learning License Gate styles.");
assert(css.includes(".command-network-royalty-ledger"), "styles.css is missing Network Learning Royalty Ledger styles.");
assert(css.includes(".command-network-settlement-console"), "styles.css is missing Network Learning Settlement Console styles.");
assert(css.includes(".command-network-clearinghouse"), "styles.css is missing Network Learning Clearinghouse styles.");
assert(css.includes(".command-network-trust-market"), "styles.css is missing Network Learning Trust Market styles.");
assert(css.includes(".command-network-demand-router"), "styles.css is missing Network Learning Demand Router styles.");
assert(css.includes(".command-network-outcome-exchange"), "styles.css is missing Network Outcome Exchange styles.");
assert(css.includes(".command-network-value-governor"), "styles.css is missing Network Value Governor styles.");
assert(css.includes(".command-network-value-audit-trail"), "styles.css is missing Network Value Audit Trail styles.");
assert(css.includes(".command-network-value-review-board"), "styles.css is missing Network Value Review Board styles.");
assert(css.includes(".command-network-decision-release-gate"), "styles.css is missing Network Decision Release Gate styles.");
assert(css.includes(".command-network-release-outcome-monitor"), "styles.css is missing Network Release Outcome Monitor styles.");
assert(css.includes(".command-network-outcome-learning-governor"), "styles.css is missing Network Outcome Learning Governor styles.");
assert(css.includes(".command-closed-loop-learning-control-room"), "styles.css is missing Closed-Loop Learning Control Room styles.");
assert(css.includes(".command-learning-flywheel-evidence-board"), "styles.css is missing Learning Flywheel Evidence Board styles.");
assert(css.includes(".command-serenity-experiment-prioritizer"), "styles.css is missing Serenity Experiment Prioritizer styles.");
assert(css.includes(".command-global-launch-serenity-console"), "styles.css is missing Global Launch Serenity Console styles.");
assert(css.includes(".command-learning-network-fold"), "styles.css is missing Serenity Network Fold styles.");
assert(css.includes("letter-spacing: 0"), "styles.css should keep letter spacing neutral.");
assert(!/letter-spacing:\s*-/i.test(css), "styles.css contains negative letter spacing.");

assert(seed?.company?.name === "Capsa Engineering & Contracting LLC", "SEED_DATA has the wrong company.");
assert(Array.isArray(seed?.users) && seed.users.length >= 3, "SEED_DATA is missing demo users.");
assert(seed.users.some((user) => user.email === "admin@pursuitdesk.app" && user.password === "demo123"), "SEED_DATA is missing the admin demo login.");
assert(Array.isArray(seed?.records) && seed.records.length > 0, "SEED_DATA is missing records.");
assert(seed.records.some((record) => record.type === "Tender"), "SEED_DATA is missing tender records.");
assert(seed.records.some((record) => record.type === "Project"), "SEED_DATA is missing project records.");

if (failures.length) {
  console.error("Static check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("PursuitDesk static check passed.");
