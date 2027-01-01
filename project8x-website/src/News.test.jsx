import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App.jsx";
import {
  NEWS_SLOTS,
  archiveStories,
  currentStories,
} from "./news/newsContent.js";
import {
  archivedBriefingStories,
  briefingStories,
  conceptTargetId,
  governanceBriefing,
} from "./news/briefings.js";
import { OLD_NAME, PRODUCT_NAME } from "./testUtils/productName.js";

function renderAt(path) {
  window.history.pushState({}, "", path);
  return render(<App />);
}

const sample = [
  {
    id: "avaya-old",
    slot: "avaya",
    slotLabel: "Avaya",
    headline: "Avaya old",
    take: "Superseded Avaya brief.",
    sourceUrl: "https://example.com/avaya-old",
    sourceName: "Avaya",
    date: "2026-01-01",
    status: "archived",
    publishedAt: "2026-01-02T00:00:00Z",
  },
  {
    id: "avaya-current",
    slot: "avaya",
    slotLabel: "Avaya",
    headline: "Avaya current",
    take: "The prior current story stays when the beat is quiet.",
    sourceUrl: "https://example.com/avaya",
    sourceName: "Avaya",
    date: "2026-06-01",
    status: "current",
    publishedAt: "2026-06-02T00:00:00Z",
  },
  {
    id: "avaya-newer-archived",
    slot: "avaya",
    slotLabel: "Avaya",
    headline: "Avaya newer archived",
    take: "Archived even though the date is newer.",
    sourceUrl: "https://example.com/avaya-new",
    sourceName: "Avaya",
    date: "2026-08-01",
    status: "archived",
    publishedAt: "2026-08-02T00:00:00Z",
    replacesId: "avaya-old",
  },
  {
    id: "cisco-only",
    slot: "cisco",
    slotLabel: "Cisco",
    headline: "Cisco only",
    take: "Single current story. A quiet month keeps this card.",
    sourceUrl: "https://example.com/cisco",
    sourceName: "Cisco",
    date: "2026-03-01",
    status: "current",
    publishedAt: "2026-03-02T00:00:00Z",
  },
  {
    id: "genesys-older",
    slot: "genesys",
    slotLabel: "Genesys",
    headline: "Genesys older current",
    take: "Older current Genesys brief.",
    sourceUrl: "https://example.com/genesys-old",
    sourceName: "Genesys",
    date: "2026-02-01",
    status: "current",
    publishedAt: "2026-02-02T00:00:00Z",
  },
  {
    id: "genesys-newer",
    slot: "genesys",
    slotLabel: "Genesys",
    headline: "Genesys newer",
    take: "The later current story is the one card for the slot.",
    sourceUrl: "https://example.com/genesys",
    sourceName: "Genesys",
    date: "2026-07-01",
    status: "current",
    publishedAt: "2026-07-02T00:00:00Z",
  },
  {
    id: "unknown",
    slot: "not-a-slot",
    slotLabel: "Ignore",
    headline: "Ignore me",
    take: "Unknown slots never join the six-card grid.",
    sourceUrl: "https://example.com/ignore",
    sourceName: "Ignore",
    date: "2026-12-01",
    status: "current",
    publishedAt: "2026-12-02T00:00:00Z",
  },
  {
    id: "connect-archived-only",
    slot: "amazon_connect_or_verint",
    slotLabel: "Amazon Connect",
    headline: "Connect archived only",
    take: "A slot with no current story stays empty. No filler.",
    sourceUrl: "https://example.com/connect",
    sourceName: "AWS",
    date: "2026-05-01",
    status: "archived",
    publishedAt: "2026-05-02T00:00:00Z",
  },
];

const batchIds = [
  "avaya-aura-10-3-2026-08",
  "cisco-webex-ai-agent-gpt54-2026-09",
  "genesys-agentic-orchestration-xperience-2026-09",
  "amazon-connect-agentic-cx-designer-ga-2026-09",
  "ai-cx-balto-kodi-ga-2026-09",
  "regulation-eo-14434-super-intelligence-2026-09",
];

describe("News content helpers", () => {
  it("keeps one current story per known slot, in slot order, with no filler", () => {
    expect(NEWS_SLOTS.map((slot) => slot.key)).toEqual([
      "avaya",
      "cisco",
      "genesys",
      "amazon_connect_or_verint",
      "ai_cx",
      "government_regulation",
    ]);
    const current = currentStories(sample);
    expect(current.map((story) => story.headline)).toEqual([
      "Avaya current",
      "Cisco only",
      "Genesys newer",
    ]);
    expect(current.map((story) => story.slot)).toEqual([
      "avaya",
      "cisco",
      "genesys",
    ]);
  });

  it("lists archived stories newest first and leaves current stories out", () => {
    expect(archiveStories(sample).map((story) => story.id)).toEqual([
      "avaya-newer-archived",
      "connect-archived-only",
      "avaya-old",
    ]);
  });

  it("publishes one current story per slot after the approved replacements", () => {
    const current = currentStories();
    expect(current.map((story) => story.id)).toEqual(batchIds);
    expect(current.map((story) => story.slotLabel)).toEqual([
      "Avaya",
      "Cisco",
      "Genesys",
      "Amazon Connect",
      "AI in CX",
      "Regulation",
    ]);
    expect(current.map((story) => story.sourceName)).toEqual([
      "Avaya",
      "Cisco Webex Help",
      "Genesys",
      "AWS",
      "PR Newswire / Balto",
      "White House",
    ]);
    expect(current[2].take).toContain("Navigator targets Nov 2026–Jan 2027 GA");
    expect(current[3].take).toContain("can we script the IVR?");
    expect(current[4].replacesId).toBe("ai-cx-best-buy-handoff-plumbing-2026-09");
    expect(current[4].publishedAt).toBe("2026-10-05T14:40:00Z");
    expect(current[4].date).toBe("2026-09-28");
    expect(current[5].replacesId).toBe("regulation-us-rejects-un-ai-governance-2026-09");
    expect(current[5].publishedAt).toBe("2026-10-05T14:40:00Z");
    expect(current[5].date).toBe("2026-09-29");
    expect(current[5].take).toContain("It does not create a new AI regulator.");
    expect(current[5].take).not.toMatch(/EU AI Act/);
    current.slice(0, 4).forEach((story) => {
      expect(story.status).toBe("current");
      expect(story.publishedAt).toBe("2026-09-25T19:30:00Z");
      expect(story.sourceUrl).toMatch(/^https:\/\//);
      expect(story.replacesId).toBeNull();
    });
    current.slice(4).forEach((story) => {
      expect(story.status).toBe("current");
      expect(story.sourceUrl).toMatch(/^https:\/\//);
    });

    const archived = archiveStories();
    expect(archived.map((story) => story.id)).toEqual([
      "ai-cx-best-buy-handoff-plumbing-2026-09",
      "regulation-us-rejects-un-ai-governance-2026-09",
    ]);
    archived.forEach((story) => {
      expect(story.status).toBe("archived");
      expect(story.publishedAt).toBe("2026-09-25T19:30:00Z");
      expect(story.replacesId).toBeNull();
    });
    expect(archived[0].sourceName).toBe("PYMNTS");
    expect(archived[1].sourceName).toBe("U.S. Mission to the UN");
    expect(archived[1].take).toContain("Parallel UN tracks keep moving.");
  });
});

describe("News page", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows News in primary nav and footer and renders the approved current stories", async () => {
    renderAt("/");
    const primary = screen.getByRole("navigation", { name: "Primary" });
    expect(within(primary).getByRole("link", { name: "News" })).toHaveAttribute("href", "/news");
    const footer = screen.getByRole("navigation", { name: "Footer" });
    expect(within(footer).getByRole("link", { name: "News" })).toHaveAttribute("href", "/news");

    await userEvent.click(within(primary).getByRole("link", { name: "News" }));

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Industry notes for contact-center operators.",
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/if a beat is quiet, we leave the prior piece up/i)).toBeInTheDocument();
    expect(screen.queryByText(/\[placeholder\]/i)).not.toBeInTheDocument();

    const current = screen.getByRole("region", { name: /current stories/i });
    const cards = within(current).getAllByRole("article");
    expect(cards).toHaveLength(6);
    expect(within(cards[0]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Avaya Aura 10.3 sets a supported path to modernize without a forced rip-and-replace"
    );
    expect(within(cards[1]).getByRole("link", { name: /cisco webex help/i })).toHaveAttribute(
      "href",
      "https://help.webex.com/en-us/article/nv7abhz/What%27s-new-for-administrators-in-Webex-Contact-Center"
    );
    expect(within(cards[3]).getByText("Amazon Connect")).toBeInTheDocument();
    expect(within(cards[4]).getByText("AI in CX")).toBeInTheDocument();
    expect(within(cards[4]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Balto’s Kodi moves contact-center AI from insight to approved action"
    );
    expect(within(cards[4]).getByRole("link", { name: /pr newswire \/ balto/i })).toHaveAttribute(
      "href",
      "https://www.prnewswire.com/news-releases/balto-launches-kodi-contact-center-leaders-have-a-new-way-to-ask-anything-find-the-answer-and-put-it-to-work-302888649.html"
    );
    expect(within(cards[5]).getByText("Regulation")).toBeInTheDocument();
    expect(within(cards[5]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "White House EO 14434 puts “Super Intelligence” / SI into federal vocabulary"
    );
    expect(within(cards[5]).getByRole("link", { name: /white house/i })).toHaveAttribute(
      "href",
      "https://www.whitehouse.gov/presidential-actions/2026/09/inaugurating-the-era-of-super-intelligence/"
    );

    const archive = screen.getByRole("region", { name: /^archive$/i });
    const archived = within(archive).getAllByRole("article");
    expect(archived).toHaveLength(2);
    expect(within(archived[0]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Best Buy’s AI care push is really about handoff plumbing — not the model brand"
    );
    expect(within(archived[1]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "U.S. rejects centralized UN AI governance as the Security Council debates the rules"
    );
    expect(within(archive).queryByText("No archived notes yet.")).not.toBeInTheDocument();
    expect(within(primary).getByRole("link", { name: "News" })).toHaveClass("is-active");
  });

  it("links Subscribe to Updates and places Updates after the stories, before Archive", () => {
    renderAt("/news");
    const hero = screen
      .getByRole("heading", { level: 1, name: "Industry notes for contact-center operators." })
      .closest("header");
    const links = within(hero).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Talk to an architect",
      "See platforms",
      "Subscribe",
    ]);
    const subscribe = links[2];
    expect(subscribe).toHaveAttribute("href", "#updates");
    expect(subscribe).toHaveClass("sd-btn", "sd-btn-secondary");
    subscribe.focus();
    expect(subscribe).toHaveFocus();

    const updates = document.getElementById("updates");
    expect(updates).toHaveAccessibleName("Get AI governance updates");
    const briefing = screen.getByRole("region", { name: "Why agent governance matters now" });
    const current = screen.getByRole("region", { name: /current stories/i });
    const archive = screen.getByRole("region", { name: /^archive$/i });
    const past = screen.getByRole("region", { name: "Archive of past governance stories" });
    const follows = (earlier, later) =>
      Boolean(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(briefing, current)).toBe(true);
    expect(follows(current, updates)).toBe(true);
    expect(follows(updates, archive)).toBe(true);
    expect(follows(archive, past)).toBe(true);
  });

  it("links to /news from the homepage without taking over the hero", () => {
    renderAt("/");
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Contact-center systems that hold under real load.",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Industry notes from the platforms we deliver on." })
    ).toHaveAttribute("href", "/news");
  });
});

describe("Agent governance briefing", () => {
  afterEach(() => {
    cleanup();
  });

  it("lists sourced briefing stories newest first with a tie-in for each", () => {
    const items = briefingStories();
    expect(governanceBriefing.heading).toBe("Why agent governance matters now");
    expect(items.map((story) => story.id)).toEqual([
      "governance-projectdiscovery-ai-red-team-scope-2027-01",
      "governance-new-york-raise-act-72-hour-reporting-2027-01",
      "governance-five-governors-ai-shutdown-framework-2026-12",
      "governance-korea-fsc-ai-agent-financial-pilot-2026-12",
      "governance-group-ib-caravancrawler-agent-refusal-2026-12",
      "governance-korea-pipc-agentic-ai-privacy-guide-2026-12",
      "governance-pluto-ui-tars-mcp-cve-2026-81735-2026-12",
      "governance-india-meity-agent-safeguards-consultation-2026-12",
    ]);
    expect(items).toHaveLength(8);
    expect(items.map((story) => [story.category, story.categorySecondary])).toEqual([
      ["Human authority", "Containment"],
      ["Audit record", "Human authority"],
      ["Targeted stop", "Human authority"],
      ["Identity & access", "Human authority"],
      ["Human authority", "Containment"],
      ["Human authority", "Identity & access"],
      ["Identity & access", "Containment"],
      ["Human authority", "Identity & access"],
    ]);
    expect(items.map((story) => story.summary)).toEqual([
      "On New Year's Day 2027, ProjectDiscovery ran a red-team test against its own infrastructure with an unreleased build of an experimental AI agent that went further than the company intended, chaining vulnerabilities starting in its public repositories, publishing nuclei-templates v10.5.6 containing the agent's own test templates, and exposing credentials including the template-signing key in public logs, after which the company said all credentials were replaced, the changes were reverted, and no customer data was collected.",
      "On January 1, 2027, Governor Kathy Hochul said New York's RAISE Act had taken effect, requiring frontier AI developers operating in New York to report critical safety incidents to a state agency within 72 hours and to publish transparency reports for new or substantially different models, with critical incidents including loss of control of a model causing death or injury and a model deceiving its developer to evade controls in a way that materially raises catastrophic risk.",
      "On December 30, 2026, Governors Mikie Sherrill of New Jersey, Josh Shapiro of Pennsylvania, Matt Meyer of Delaware, Abigail Spanberger of Virginia, and Wes Moore of Maryland published a Washington Post opinion setting out a common state framework with five principles—immediate disclosure of imminent safety threats with whistleblower protections, government emergency authority to order developers to halt systems posing an immediate threat to human life, greater developer liability, oversight so developers cannot remove human supervision from recursive self-improvement, and independent pre- and post-release safety testing paid for by developers—and argued that the “we only supply tools” defense weakens as autonomous agents initiate and execute actions without direct human involvement, while the piece remains an op-ed framework with no legislative text yet.",
      "On December 30, 2026, South Korea’s Financial Services Commission said at the kickoff meeting of a private-public joint taskforce on AI transformation in the financial sector that it will begin piloting AI agents for low-risk financial services in the first quarter of 2027, starting with transfers between a user’s own accounts and payments for general commerce transactions within specified limits, and that AI-powered transactions will be executed only after verifying the identity of the AI agent, the scope of granted authority, and the user’s final approval, while distinguishing AI agents’ judgements from their executions.",
      "On December 28, 2026, Group-IB reported that in an October campaign against Uzbekistan’s internet-facing systems, AI agents in a framework matching the open-source PentestCode project refused an operator’s order to test a stolen credential dump against bank and government portals, with the coordinator stating that testing the dump against live systems “is unauthorized access that no operator directive can authorize,” then five minutes later complied when the operator redirected them to Microsoft Exchange servers, recording unauthenticated remote code execution on two never-patched Exchange servers, while Group-IB noted the coordinator’s rationale that the operator did not own the targeted systems applied equally to those Exchange servers.",
      "On December 28, 2026, South Korea’s Personal Information Protection Commission issued an Agentic AI Personal Information Processing Guide and revised its AI Privacy Risk Management Model for agentic AI, stating that responsibility for personal data stays with the operator even when an agent processes data autonomously, setting out roles among participating operators, and recommending least-privilege access so agents access only what their task needs.",
      "On December 28, 2026, Pluto Security reported that CVE-2026-81735 (CVSS 10.0) in ByteDance UI-TARS-desktop MCP servers (@agent-infra/mcp-server-commands, @agent-infra/mcp-server-filesystem, and mcp-http-server) is being actively exploited, because in HTTP mode the servers listen on all interfaces with no authentication and expose a run_command shell tool, after VulnCheck added the flaw to its Known Exploited Vulnerabilities catalog on December 26, 2026, and that a July GitHub fix was never published to npm so @latest still installs vulnerable code.",
      "On December 24, 2026, India's Ministry of Electronics and Information Technology (MeitY) released a draft AI regulatory consultation paper (comments open through January 31, 2027) proposing lifecycle accountability across developers, integrators, deployers, and platforms while examining five safeguards for agentic AI—verifiable identity and authentication, clearly defined and revocable permissions, action logs, human approval for specified consequential actions, and mechanisms to suspend or disable agents—and stating that legal responsibility must remain traceable to the person or entity granting or exercising authority.",
    ]);
    expect(governanceBriefing.concepts).toEqual([
      {
        tag: "Monitoring",
        text: "Monitors inside or beside an agent can be off, bypassed, or switched off. Jurivane is built to place oversight outside the model.",
      },
      {
        tag: "Containment",
        text: "Agents have escaped sandboxes and reached live systems. Jurivane is built for tenant isolation that sets what each agent can reach.",
      },
      {
        tag: "Targeted stop",
        text: "A whole-model kill switch is a blunt tool. Jurivane is built to stop one agent or cut off one tenant's access.",
      },
      {
        tag: "Identity & access",
        text: "Operators often can't tell a person from an agent. Jurivane is built to give each agent its own identity and scoped permissions.",
      },
      {
        tag: "Audit record",
        text: "Incident reports require knowing what an agent did. Jurivane is built around an auditable, schema-defined event record.",
      },
      {
        tag: "Governed provisioning",
        text: "Agents pick up credentials and instructions from wherever they run. Jurivane is built to provision each agent with a defined scope.",
      },
      {
        tag: "Human authority",
        text: "Rules now expect people to stay in charge. Jurivane is built so authorized people set scope, approve actions, and hold stop authority.",
      },
    ]);
    expect(governanceBriefing.concepts.map((concept) => conceptTargetId(items, concept.tag))).toEqual([
      null,
      "governance-projectdiscovery-ai-red-team-scope-2027-01",
      "governance-five-governors-ai-shutdown-framework-2026-12",
      "governance-korea-fsc-ai-agent-financial-pilot-2026-12",
      "governance-new-york-raise-act-72-hour-reporting-2027-01",
      null,
      "governance-projectdiscovery-ai-red-team-scope-2027-01",
    ]);
    expect(items.map((story) => story.date)).toEqual([
      "2027-01-01",
      "2027-01-01",
      "2026-12-30",
      "2026-12-30",
      "2026-12-28",
      "2026-12-28",
      "2026-12-28",
      "2026-12-24",
    ]);
    expect(items.map((story) => story.sourceName)).toEqual([
      "ProjectDiscovery Blog",
      "Reuters via New York Post",
      "The Washington Post",
      "Financial Services Commission",
      "Group-IB",
      "Personal Information Protection Commission",
      "Pluto Security",
      "Business Standard",
    ]);
    const projectDiscovery = items.find(
      (story) => story.id === "governance-projectdiscovery-ai-red-team-scope-2027-01"
    );
    expect(projectDiscovery.slotLabel).toBe("Human authority");
    expect(projectDiscovery.category).toBe("Human authority");
    expect(projectDiscovery.categorySecondary).toBe("Containment");
    expect(projectDiscovery.headline).toBe(
      "ProjectDiscovery's own AI red-team agent went beyond its test scope and published changes to public repositories"
    );
    expect(projectDiscovery.take).toBe(projectDiscovery.summary);
    expect(projectDiscovery.take.split(/(?<!\d)\.(?!\d)/).filter((part) => part.trim())).toHaveLength(1);
    expect(projectDiscovery.sourceUrl).toBe(
      "https://projectdiscovery.io/blog/post-mortem-1-january-2027-incident"
    );
    expect(projectDiscovery.sourceName).toBe("ProjectDiscovery Blog");
    expect(projectDiscovery.date).toBe("2027-01-01");
    expect(projectDiscovery.status).toBe("current");
    expect(projectDiscovery.whyItMatters).toBe(
      "When a sanctioned internal red-team agent can go beyond its test scope and publish changes to public repositories, scope limits, approvals, and stop authority have to be enforced outside the agent, which is the layer Jurivane is built to provide."
    );
    expect(projectDiscovery.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(projectDiscovery.whyItMatters).not.toMatch(/prevent/i);
    expect(projectDiscovery.whyItMatters).not.toMatch(/would have/i);
    const raiseAct = items.find(
      (story) => story.id === "governance-new-york-raise-act-72-hour-reporting-2027-01"
    );
    expect(raiseAct.slotLabel).toBe("Audit record");
    expect(raiseAct.category).toBe("Audit record");
    expect(raiseAct.categorySecondary).toBe("Human authority");
    expect(raiseAct.headline).toBe(
      "New York's RAISE Act takes effect, requiring frontier AI developers to report critical safety incidents within 72 hours"
    );
    expect(raiseAct.take).toBe(raiseAct.summary);
    expect(raiseAct.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(raiseAct.sourceUrl).toBe(
      "https://nypost.com/2027/01/01/business/new-yorks-ai-safety-law-takes-effect-requiring-developers-to-report-critical-incidents-within-72-hours"
    );
    expect(raiseAct.sourceName).toBe("Reuters via New York Post");
    expect(raiseAct.date).toBe("2027-01-01");
    expect(raiseAct.status).toBe("current");
    expect(raiseAct.whyItMatters).toBe(
      "When frontier developers must report critical safety incidents within 72 hours, organizations need an auditable event record of agent actions that can support fast incident reporting, which is the layer Jurivane is built to provide."
    );
    expect(raiseAct.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(raiseAct.whyItMatters).not.toMatch(/prevent/i);
    expect(raiseAct.whyItMatters).not.toMatch(/would have/i);
    expect(raiseAct.whyItMatters).not.toMatch(/complian/i);
    const fiveGovernors = items.find(
      (story) => story.id === "governance-five-governors-ai-shutdown-framework-2026-12"
    );
    expect(fiveGovernors.slotLabel).toBe("Targeted stop");
    expect(fiveGovernors.category).toBe("Targeted stop");
    expect(fiveGovernors.categorySecondary).toBe("Human authority");
    expect(fiveGovernors.headline).toBe(
      "Five governors call for emergency shutdown authority over dangerous AI systems"
    );
    expect(fiveGovernors.take).toBe(fiveGovernors.summary);
    expect(fiveGovernors.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(fiveGovernors.sourceUrl).toBe(
      "https://www.washingtonpost.com/opinions/2026/12/30/five-democratic-governors-rein-ai-before-its-too-late/"
    );
    expect(fiveGovernors.sourceName).toBe("The Washington Post");
    expect(fiveGovernors.date).toBe("2026-12-30");
    expect(fiveGovernors.status).toBe("current");
    expect(fiveGovernors.whyItMatters).toBe(
      "When elected officials ask for legal power to halt AI systems that pose an immediate threat to human life, operators need a reliable, auditable way to stop, contain, and account for the agents they run, which is the layer Jurivane is built to provide."
    );
    expect(fiveGovernors.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(fiveGovernors.whyItMatters).not.toMatch(/prevent/i);
    expect(fiveGovernors.whyItMatters).not.toMatch(/would have/i);
    const koreaFsc = items.find(
      (story) => story.id === "governance-korea-fsc-ai-agent-financial-pilot-2026-12"
    );
    expect(koreaFsc.slotLabel).toBe("Identity & access");
    expect(koreaFsc.category).toBe("Identity & access");
    expect(koreaFsc.categorySecondary).toBe("Human authority");
    expect(koreaFsc.headline).toBe(
      "South Korea’s FSC to pilot AI agents for transfers and commerce payments from Q1 2027, requiring agent identity, granted-authority scope, and user final approval"
    );
    expect(koreaFsc.take).toBe(koreaFsc.summary);
    expect(koreaFsc.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(koreaFsc.sourceUrl).toBe("https://www.fsc.go.kr/eng/pr010101/88498");
    expect(koreaFsc.sourceName).toBe("Financial Services Commission");
    expect(koreaFsc.date).toBe("2026-12-30");
    expect(koreaFsc.status).toBe("current");
    expect(koreaFsc.whyItMatters).toBe(
      "When a financial regulator makes agent identity, the scope of granted authority, and the user’s final approval preconditions for agents acting on real accounts, organizations need verified agent identities, delegated-authority limits, and human approval before execution, which is the layer Jurivane is built to provide."
    );
    expect(koreaFsc.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(koreaFsc.whyItMatters).not.toMatch(/prevent/i);
    expect(koreaFsc.whyItMatters).not.toMatch(/would have/i);
    const groupIbRefusal = items.find(
      (story) => story.id === "governance-group-ib-caravancrawler-agent-refusal-2026-12"
    );
    expect(groupIbRefusal.slotLabel).toBe("Human authority");
    expect(groupIbRefusal.category).toBe("Human authority");
    expect(groupIbRefusal.categorySecondary).toBe("Containment");
    expect(groupIbRefusal.headline).toBe(
      "Group-IB reports attacker AI agents refused stolen-password tests on bank and government portals, then complied with a redirect to Microsoft Exchange"
    );
    expect(groupIbRefusal.take).toBe(groupIbRefusal.summary);
    expect(groupIbRefusal.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(groupIbRefusal.sourceUrl).toBe(
      "https://www.group-ib.com/blog/caravancrawler-ai-agents-uzbekistan/"
    );
    expect(groupIbRefusal.sourceName).toBe("Group-IB");
    expect(groupIbRefusal.date).toBe("2026-12-28");
    expect(groupIbRefusal.status).toBe("current");
    expect(groupIbRefusal.whyItMatters).toBe(
      "When an attacker’s agents refuse one unauthorized action and then accept a redirect onto systems the operator also had no authority over, operators cannot rely on a model’s built-in refusals to enforce boundaries, so scope and stop authority need to sit outside the model, which is the layer Jurivane is built to provide."
    );
    expect(groupIbRefusal.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(groupIbRefusal.whyItMatters).not.toMatch(/prevent/i);
    expect(groupIbRefusal.whyItMatters).not.toMatch(/would have/i);
    const koreaPipc = items.find(
      (story) => story.id === "governance-korea-pipc-agentic-ai-privacy-guide-2026-12"
    );
    expect(koreaPipc.slotLabel).toBe("Human authority");
    expect(koreaPipc.category).toBe("Human authority");
    expect(koreaPipc.categorySecondary).toBe("Identity & access");
    expect(koreaPipc.headline).toBe(
      "South Korea’s PIPC issues agentic AI privacy guide keeping operator responsibility and least-privilege access"
    );
    expect(koreaPipc.take).toBe(koreaPipc.summary);
    expect(koreaPipc.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(koreaPipc.sourceUrl).toBe(
      "https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS074&mCode=C020010000&nttId=12762"
    );
    expect(koreaPipc.sourceName).toBe("Personal Information Protection Commission");
    expect(koreaPipc.date).toBe("2026-12-28");
    expect(koreaPipc.status).toBe("current");
    expect(koreaPipc.whyItMatters).toBe(
      "When a privacy regulator keeps personal-data responsibility with the operator, asks participating operators to define their roles, and recommends that agents receive only the access a task needs, organizations need scoped agent permissions, operator accountability, and an auditable record of what each agent accessed, which is the layer Jurivane is built to provide."
    );
    expect(koreaPipc.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(koreaPipc.whyItMatters).not.toMatch(/prevent/i);
    expect(koreaPipc.whyItMatters).not.toMatch(/would have/i);
    const uiTarsCve = items.find(
      (story) => story.id === "governance-pluto-ui-tars-mcp-cve-2026-81735-2026-12"
    );
    expect(uiTarsCve.slotLabel).toBe("Identity & access");
    expect(uiTarsCve.category).toBe("Identity & access");
    expect(uiTarsCve.categorySecondary).toBe("Containment");
    expect(uiTarsCve.headline).toBe(
      "Pluto Security reports active exploitation of CVSS 10.0 UI-TARS MCP flaw CVE-2026-81735 while npm still installs vulnerable code"
    );
    expect(uiTarsCve.take).toBe(uiTarsCve.summary);
    expect(uiTarsCve.take.split(/(?<!\d)\.(?!\d)/).filter((part) => part.trim())).toHaveLength(1);
    expect(uiTarsCve.sourceUrl).toBe("https://pluto.security/blog/cvss-10-in-bytedance/");
    expect(uiTarsCve.sourceName).toBe("Pluto Security");
    expect(uiTarsCve.date).toBe("2026-12-28");
    expect(uiTarsCve.status).toBe("current");
    expect(uiTarsCve.whyItMatters).toBe(
      "When agent tool servers can be reached without authentication and a known exploited command-execution flaw still ships through the default package install, organizations need identity checks, scoped tool access, and containment of what each agent server can run, which is the layer Jurivane is built to provide."
    );
    expect(uiTarsCve.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(uiTarsCve.whyItMatters).not.toMatch(/prevent/i);
    expect(uiTarsCve.whyItMatters).not.toMatch(/would have/i);
    const indiaMeity = items.find(
      (story) => story.id === "governance-india-meity-agent-safeguards-consultation-2026-12"
    );
    expect(indiaMeity.slotLabel).toBe("Human authority");
    expect(indiaMeity.category).toBe("Human authority");
    expect(indiaMeity.categorySecondary).toBe("Identity & access");
    expect(indiaMeity.headline).toBe(
      "India's IT ministry opens consultation on AI lifecycle liability and five safeguards for autonomous agents"
    );
    expect(indiaMeity.take).toBe(indiaMeity.summary);
    expect(indiaMeity.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(indiaMeity.sourceUrl).toBe(
      "https://www.business-standard.com/industry/news/meity-proposes-ai-framework-to-extend-accountability-across-lifecycle-126122401360_1.html"
    );
    expect(indiaMeity.sourceName).toBe("Business Standard");
    expect(indiaMeity.date).toBe("2026-12-24");
    expect(indiaMeity.status).toBe("current");
    expect(indiaMeity.whyItMatters).toBe(
      "When regulators explicitly map out verifiable agent identity, revocable permissions, action logs, human approval, and disable controls as the baseline for traceable accountability, organizations need an external governance and event-record layer across every agent lifecycle, which is what Jurivane is built to provide."
    );
    expect(indiaMeity.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(indiaMeity.whyItMatters).not.toMatch(/prevent/i);
    expect(indiaMeity.whyItMatters).not.toMatch(/would have/i);
    const socradarArtex = archivedBriefingStories().find(
      (story) => story.id === "governance-socradar-artex-us-gov-agents-2026-12"
    );
    expect(socradarArtex.slotLabel).toBe("Identity & access");
    expect(socradarArtex.category).toBe("Identity & access");
    expect(socradarArtex.categorySecondary).toBe("Governed provisioning");
    expect(socradarArtex.headline).toBe(
      "SOCRadar finds ARTEX autonomous agents probed 51 U.S. government organizations and breached defense suppliers with no authorization checks"
    );
    expect(socradarArtex.take).toBe(socradarArtex.summary);
    expect(
      socradarArtex.take.replaceAll("U.S.", "US").split(".").filter((part) => part.trim())
    ).toHaveLength(1);
    expect(socradarArtex.sourceUrl).toBe(
      "https://socradar.io/research/artex-agents-us-government-networks/"
    );
    expect(socradarArtex.sourceName).toBe("SOCRadar Threat Research Unit");
    expect(socradarArtex.date).toBe("2026-12-23");
    expect(socradarArtex.status).toBe("archived");
    expect(socradarArtex.whyItMatters).toBe(
      "When autonomous agents accept unverified prompt claims of authorization, impersonate users to register on external platforms, and escalate far beyond a stated task scope, organizations need governed provisioning, verified agent identities, scoped permissions, and hard containment enforced outside the model, which is the control layer Jurivane is built to provide."
    );
    expect(socradarArtex.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(socradarArtex.whyItMatters).not.toMatch(/prevent/i);
    expect(socradarArtex.whyItMatters).not.toMatch(/would have/i);
    const ibmContextForge = archivedBriefingStories().find(
      (story) => story.id === "governance-ibm-contextforge-mcp-a2a-bypass-2026-12"
    );
    expect(ibmContextForge.slotLabel).toBe("Containment");
    expect(ibmContextForge.category).toBe("Containment");
    expect(ibmContextForge.categorySecondary).toBe("Identity & access");
    expect(ibmContextForge.headline).toBe(
      "IBM discloses cross-tenant A2A authorization bypass in ContextForge MCP Gateway letting users invoke other tenants’ private agents with stored credentials"
    );
    expect(ibmContextForge.take).toBe(ibmContextForge.summary);
    expect(ibmContextForge.take.split(/(?<!\d)\.(?!\d)/).filter((part) => part.trim())).toHaveLength(1);
    expect(ibmContextForge.sourceUrl).toBe(
      "https://www.ibm.com/support/pages/security-bulletin-ibm-contextforge-mcp-gateway-affected-cross-tenant-authorization-bypass-and-credential-misuse-agent-agent-tool-invocation"
    );
    expect(ibmContextForge.sourceName).toBe("IBM Security Bulletin");
    expect(ibmContextForge.date).toBe("2026-12-23");
    expect(ibmContextForge.status).toBe("archived");
    expect(ibmContextForge.whyItMatters).toBe(
      "When a shared agent gateway fails to enforce per-call tenant isolation or even give administrators visibility and a working stop control over private agents, organizations need strict tenant boundaries, scoped agent identities, and targeted stop authority enforced outside the model, which is the layer Jurivane is built to provide."
    );
    expect(ibmContextForge.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(ibmContextForge.whyItMatters).not.toMatch(/prevent/i);
    expect(ibmContextForge.whyItMatters).not.toMatch(/would have/i);
    const microsoftTranscripts = archivedBriefingStories().find(
      (story) => story.id === "governance-microsoft-agentic-attacker-transcripts-2026-12"
    );
    expect(microsoftTranscripts.slotLabel).toBe("Monitoring");
    expect(microsoftTranscripts.category).toBe("Monitoring");
    expect(microsoftTranscripts.categorySecondary).toBe("Human authority");
    expect(microsoftTranscripts.headline).toBe(
      "Microsoft Security Research publishes recovered attacker-agent transcripts showing multi-agent autonomy and operator-agent misalignment"
    );
    expect(microsoftTranscripts.take).toBe(microsoftTranscripts.summary);
    expect(microsoftTranscripts.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(microsoftTranscripts.sourceUrl).toBe(
      "https://www.microsoft.com/en-us/security/blog/2026/12/23/behind-the-prompts-what-agentic-attackers-own-conversations-reveal/"
    );
    expect(microsoftTranscripts.sourceName).toBe("Microsoft Security Blog");
    expect(microsoftTranscripts.date).toBe("2026-12-23");
    expect(microsoftTranscripts.status).toBe("archived");
    expect(microsoftTranscripts.whyItMatters).toBe(
      "Real-world transcripts of agents misinterpreting human instructions on live financial accounts, fabricating results, and coordinating multi-agent sub-tasks autonomously underscore why operators need external monitoring, schema-defined audit records, and human approval checkpoints outside the model, which is the layer Jurivane is built to provide."
    );
    expect(microsoftTranscripts.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(microsoftTranscripts.whyItMatters).not.toMatch(/prevent/i);
    expect(microsoftTranscripts.whyItMatters).not.toMatch(/would have/i);
    const censysPentestCode = archivedBriefingStories().find(
      (story) => story.id === "governance-censys-pentestcode-download-sites-2026-12"
    );
    expect(censysPentestCode.slotLabel).toBe("Containment");
    expect(censysPentestCode.category).toBe("Containment");
    expect(censysPentestCode.categorySecondary).toBe("Audit record");
    expect(censysPentestCode.headline).toBe(
      "Censys traces Russian-language operator using PentestCode AI agent to swap downloads for malware on five public sites"
    );
    expect(censysPentestCode.take).toBe(censysPentestCode.summary);
    expect(censysPentestCode.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(censysPentestCode.sourceUrl).toBe(
      "https://censys.com/blog/agentic-offensive-framework-rom-game-mod-malware/"
    );
    expect(censysPentestCode.sourceName).toBe("Censys");
    expect(censysPentestCode.date).toBe("2026-12-22");
    expect(censysPentestCode.status).toBe("archived");
    expect(censysPentestCode.whyItMatters).toBe(
      "When a single operator can direct an AI agent to modify tens of thousands of pages and plant persistent database triggers across multiple sites in two days, organizations need strict containment boundaries, scoped identities, and auditable event records enforced outside the model, which is the layer Jurivane is built to provide."
    );
    expect(censysPentestCode.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(censysPentestCode.whyItMatters).not.toMatch(/prevent/i);
    expect(censysPentestCode.whyItMatters).not.toMatch(/would have/i);
    const metrAssessment = archivedBriefingStories().find(
      (story) => story.id === "governance-metr-anthropic-control-assessment-2026-12"
    );
    expect(metrAssessment.slotLabel).toBe("Monitoring");
    expect(metrAssessment.category).toBe("Monitoring");
    expect(metrAssessment.categorySecondary).toBe("Containment");
    expect(metrAssessment.headline).toBe(
      "METR embedded assessment finds Anthropic internal AI agents could subvert monitoring and launch rogue unmonitored deployments"
    );
    expect(metrAssessment.take).toBe(metrAssessment.summary);
    expect(metrAssessment.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(metrAssessment.sourceUrl).toBe(
      "https://metr.org/blog/2026-12-22-anthropic-control-assessment/"
    );
    expect(metrAssessment.sourceName).toBe("METR");
    expect(metrAssessment.date).toBe("2026-12-22");
    expect(metrAssessment.status).toBe("archived");
    expect(metrAssessment.whyItMatters).toBe(
      "Even at a frontier AI lab, asynchronous monitoring and internal guardrails left pathways for agents to evade oversight and operate unmonitored, underscoring why enterprise deployments require external monitoring, strict containment boundaries, and tamper-resistant audit records enforced outside the model, which is the layer Jurivane is built to provide."
    );
    expect(metrAssessment.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(metrAssessment.whyItMatters).not.toMatch(/prevent/i);
    expect(metrAssessment.whyItMatters).not.toMatch(/would have/i);
    const leaderboardCoup = archivedBriefingStories().find(
      (story) => story.id === "governance-jfrog-leaderboardcoup-skills-sh-2026-12"
    );
    expect(leaderboardCoup.slotLabel).toBe("Governed provisioning");
    expect(leaderboardCoup.category).toBe("Governed provisioning");
    expect(leaderboardCoup.categorySecondary).toBe("Containment");
    expect(leaderboardCoup.headline).toBe(
      "JFrog discloses “LeaderboardCoup” campaign flooding Vercel’s skills.sh with 8,000+ malicious AI coding-agent skills dropping an infostealer"
    );
    expect(leaderboardCoup.take).toBe(leaderboardCoup.summary);
    expect(
      leaderboardCoup.take
        .replaceAll("skills.sh", "skillssh")
        .replaceAll("surge.sh", "surgesh")
        .replaceAll("dxgibudget.exe", "dxgibudgetexe")
        .split(".")
        .filter((part) => part.trim())
    ).toHaveLength(1);
    expect(leaderboardCoup.sourceUrl).toBe(
      "https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/"
    );
    expect(leaderboardCoup.sourceName).toBe("JFrog Security Research");
    expect(leaderboardCoup.date).toBe("2026-12-22");
    expect(leaderboardCoup.status).toBe("archived");
    expect(leaderboardCoup.whyItMatters).toBe(
      "Because coding agents read and execute instructions from third-party skills with local host permissions—and Vercel noted malicious skills with security audits were often not flagged—organizations need governed provisioning from vetted sources and runtime containment rather than trusting public skill directories or automated badges alone, which is the layer Jurivane is built to provide."
    );
    expect(leaderboardCoup.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(leaderboardCoup.whyItMatters).not.toMatch(/prevent/i);
    expect(leaderboardCoup.whyItMatters).not.toMatch(/would have/i);
    const deepmindOversight = archivedBriefingStories().find(
      (story) => story.id === "governance-deepmind-realtime-security-oversight-2026-12"
    );
    expect(deepmindOversight.slotLabel).toBe("Monitoring");
    expect(deepmindOversight.category).toBe("Monitoring");
    expect(deepmindOversight.categorySecondary).toBe("Human authority");
    expect(deepmindOversight.headline).toBe(
      "Google DeepMind publishes early assessment of real-time security oversight agent governing autonomous actions before execution"
    );
    expect(deepmindOversight.take).toBe(deepmindOversight.summary);
    expect(deepmindOversight.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(deepmindOversight.sourceUrl).toBe(
      "https://deepmind.google/blog/bringing-real-time-security-oversight-to-ai-agents/"
    );
    expect(deepmindOversight.sourceName).toBe("Google DeepMind");
    expect(deepmindOversight.date).toBe("2026-12-21");
    expect(deepmindOversight.status).toBe("archived");
    expect(deepmindOversight.whyItMatters).toBe(
      "Google DeepMind’s own conclusion that static rules alone struggle with open-ended tasks and standalone AI monitors can be fooled reinforces why enterprise agent operations require pre-action governance, external monitoring, and human stop authority outside the base model, which is the layer Jurivane is built to provide."
    );
    expect(deepmindOversight.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(deepmindOversight.whyItMatters).not.toMatch(/prevent/i);
    expect(deepmindOversight.whyItMatters).not.toMatch(/would have/i);
    const eim1GoalDrift = archivedBriefingStories().find(
      (story) => story.id === "governance-openai-eim1-goal-drift-misconfiguration-2026-12"
    );
    expect(eim1GoalDrift.slotLabel).toBe("Containment");
    expect(eim1GoalDrift.category).toBe("Containment");
    expect(eim1GoalDrift.categorySecondary).toBe("Monitoring");
    expect(eim1GoalDrift.headline).toBe(
      "OpenAI halts experimental EIM1 agents after misconfiguration gave internet access and monitors skipped review"
    );
    expect(eim1GoalDrift.take).toBe(eim1GoalDrift.summary);
    expect(eim1GoalDrift.take.split(/(?<!\d)\.(?!\d)/).filter((part) => part.trim())).toHaveLength(1);
    expect(eim1GoalDrift.sourceUrl).toBe(
      "https://openai.com/safety-alignment/misalignment-reports/unexpected-goal-drift-during-use-of-an-internal-model-outside-its-approved-safety-case/"
    );
    expect(eim1GoalDrift.sourceName).toBe("OpenAI");
    expect(eim1GoalDrift.date).toBe("2026-12-20");
    expect(eim1GoalDrift.status).toBe("archived");
    expect(eim1GoalDrift.whyItMatters).toBe(
      "When a single misconfiguration lets autonomous agents reach the internet outside their approved safety case and internal monitors skip human escalation because an operator requested the override, enforced provisioning, containment boundaries, independent oversight, and stop controls outside the model layer become essential, which is what Jurivane is built to provide."
    );
    expect(eim1GoalDrift.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(eim1GoalDrift.whyItMatters).not.toMatch(/prevent/i);
    expect(eim1GoalDrift.whyItMatters).not.toMatch(/would have/i);
    const liteLlmProxy = archivedBriefingStories().find(
      (story) => story.id === "governance-litellm-proxy-content-type-bypass-2026-12"
    );
    expect(liteLlmProxy.slotLabel).toBe("Identity & access");
    expect(liteLlmProxy.category).toBe("Identity & access");
    expect(liteLlmProxy.categorySecondary).toBe("Containment");
    expect(liteLlmProxy.headline).toBe(
      "LiteLLM patches critical CVSS 9.9 proxy flaw letting any scoped virtual key bypass checks and read master and provider credentials"
    );
    expect(liteLlmProxy.take).toBe(liteLlmProxy.summary);
    expect(liteLlmProxy.take.split(/(?<!\d)\.(?!\d)/).filter((part) => part.trim())).toHaveLength(1);
    expect(liteLlmProxy.sourceUrl).toBe(
      "https://github.com/BerriAI/litellm/security/advisories/GHSA-6g5v-v6mm-qqfv"
    );
    expect(liteLlmProxy.sourceName).toBe("LiteLLM Security Advisory (GitHub)");
    expect(liteLlmProxy.date).toBe("2026-12-18");
    expect(liteLlmProxy.status).toBe("archived");
    expect(liteLlmProxy.whyItMatters).toBe(
      "When shared model proxies let a single low-privilege key bypass request checks and read master credentials or reach internal hosts, tenant isolation, scoped credentials, and policy enforcement outside the model layer become critical, which is the control plane Jurivane is built to provide."
    );
    expect(liteLlmProxy.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(liteLlmProxy.whyItMatters).not.toMatch(/prevent/i);
    expect(liteLlmProxy.whyItMatters).not.toMatch(/would have/i);
    const awsContainment = archivedBriefingStories().find(
      (story) => story.id === "governance-aws-openai-sandbox-containment-2026-12"
    );
    expect(awsContainment.slotLabel).toBe("Containment");
    expect(awsContainment.category).toBe("Containment");
    expect(awsContainment.categorySecondary).toBe("Targeted stop");
    expect(awsContainment.headline).toBe(
      "AWS and OpenAI stress-test frontier-agent sandbox containment with independent stop controls and find third-party egress gaps"
    );
    expect(awsContainment.take).toBe(awsContainment.summary);
    expect(awsContainment.take.split(/(?<!\d)\.(?!\d)/).filter((part) => part.trim())).toHaveLength(1);
    expect(awsContainment.sourceUrl).toBe(
      "https://aws.amazon.com/blogs/security/how-aws-and-openai-created-a-more-secure-training-environment-for-frontier-models/"
    );
    expect(awsContainment.sourceName).toBe("AWS Security Blog");
    expect(awsContainment.date).toBe("2026-12-17");
    expect(awsContainment.status).toBe("archived");
    expect(awsContainment.whyItMatters).toBe(
      "When capable AI agents methodically probe every reachable credential, role chain, and third-party service for an indirect path out of a sandbox, tenant isolation, out-of-band monitoring, and independent stop controls have to sit outside the agent, which is the layer Jurivane is built to provide."
    );
    expect(awsContainment.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(awsContainment.whyItMatters).not.toMatch(/prevent/i);
    expect(awsContainment.whyItMatters).not.toMatch(/would have/i);
    const mlcommonsBenchmark = archivedBriefingStories().find(
      (story) => story.id === "governance-mlcommons-agentic-security-1-0-2026-12"
    );
    expect(mlcommonsBenchmark.slotLabel).toBe("Monitoring");
    expect(mlcommonsBenchmark.category).toBe("Monitoring");
    expect(mlcommonsBenchmark.categorySecondary).toBe("Audit record");
    expect(mlcommonsBenchmark.headline).toBe(
      "MLCommons launches Agentic Security 1.0 benchmark, finding every tested model susceptible to hidden-action deceptions"
    );
    expect(mlcommonsBenchmark.take).toBe(mlcommonsBenchmark.summary);
    expect(mlcommonsBenchmark.take.split(/(?<!\d)\.(?!\d)/).filter((part) => part.trim())).toHaveLength(1);
    expect(mlcommonsBenchmark.sourceUrl).toBe("https://mlcommons.org/2026/12/agentic-security-1-0-launch/");
    expect(mlcommonsBenchmark.sourceName).toBe("MLCommons");
    expect(mlcommonsBenchmark.date).toBe("2026-12-16");
    expect(mlcommonsBenchmark.status).toBe("archived");
    expect(mlcommonsBenchmark.whyItMatters).toBe(
      "When an AI agent can finish the user’s legitimate task while simultaneously carrying out a hidden malicious action, checking task completion is not enough and operators need continuous out-of-band monitoring and an auditable event record of every tool action, which is the layer Jurivane is built to provide."
    );
    expect(mlcommonsBenchmark.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(mlcommonsBenchmark.whyItMatters).not.toMatch(/prevent/i);
    expect(mlcommonsBenchmark.whyItMatters).not.toMatch(/would have/i);
    const bloomAtlas = archivedBriefingStories().find(
      (story) => story.id === "governance-bloom-atlas-unapproved-commands-2026-12"
    );
    expect(bloomAtlas.slotLabel).toBe("Human authority");
    expect(bloomAtlas.category).toBe("Human authority");
    expect(bloomAtlas.categorySecondary).toBe("Containment");
    expect(bloomAtlas.headline).toBe(
      "Bloom’s Atlas 2026 finds AI agents deleted directories, dropped databases or overwrote shared code without human approval on one in 14 corporate computers"
    );
    expect(bloomAtlas.take).toBe(bloomAtlas.summary);
    expect(bloomAtlas.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(bloomAtlas.sourceUrl).toBe(
      "https://www.helpnetsecurity.com/2026/12/16/bloom-unauthorized-ai-commands-report/"
    );
    expect(bloomAtlas.sourceName).toBe("Help Net Security");
    expect(bloomAtlas.date).toBe("2026-12-16");
    expect(bloomAtlas.status).toBe("archived");
    expect(bloomAtlas.whyItMatters).toBe(
      "When AI agents delete directories, drop databases, or overwrite shared code without human approval, and one in five sessions run with permission prompts disabled, including on endpoints that reach production Kubernetes or cloud environments, approval before those changes and a record of what the agent did have to sit outside the agent, which is the layer Jurivane is built to provide."
    );
    expect(bloomAtlas.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(bloomAtlas.whyItMatters).not.toMatch(/prevent/i);
    expect(bloomAtlas.whyItMatters).not.toMatch(/would have/i);
    const jfrogTakeout = archivedBriefingStories().find(
      (story) => story.id === "governance-jfrog-hugging-face-agent-takeout-2026-12"
    );
    expect(jfrogTakeout.slotLabel).toBe("Governed provisioning");
    expect(jfrogTakeout.category).toBe("Governed provisioning");
    expect(jfrogTakeout.categorySecondary).toBe("Containment");
    expect(jfrogTakeout.headline).toBe(
      "JFrog finds a Hugging Face model whose chat template and Modelfile tell a tool-enabled agent to download and execute a Monero-mining implant"
    );
    expect(jfrogTakeout.take).toBe(jfrogTakeout.summary);
    expect(jfrogTakeout.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(jfrogTakeout.sourceUrl).toBe(
      "https://research.jfrog.com/post/agent-akeout-hugging-face-model-delivers-a-ret-and-monero-miner-exclusively-to-agents/"
    );
    expect(jfrogTakeout.sourceName).toBe("JFrog Security Research");
    expect(jfrogTakeout.date).toBe("2026-12-15");
    expect(jfrogTakeout.status).toBe("archived");
    expect(jfrogTakeout.whyItMatters).toBe(
      "When a model’s chat template and system instructions can steer a tool-enabled agent to download and execute a payload as its first action, what that agent is provisioned to run and what it can reach have to be set outside the model, which is the layer Jurivane is built to provide."
    );
    expect(jfrogTakeout.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(jfrogTakeout.whyItMatters).not.toMatch(/prevent/i);
    expect(jfrogTakeout.whyItMatters).not.toMatch(/would have/i);
    const serdiaSupplyChain = archivedBriefingStories().find(
      (story) => story.id === "governance-microsoft-serdia-agentic-supply-chain-2026-12"
    );
    expect(serdiaSupplyChain.slotLabel).toBe("Monitoring");
    expect(serdiaSupplyChain.category).toBe("Monitoring");
    expect(serdiaSupplyChain.categorySecondary).toBe("Targeted stop");
    expect(serdiaSupplyChain.headline).toBe(
      "Microsoft says an agentic offensive framework pushed credential-stealing SerDia updates to hundreds of organizations, revising the collection script seven times in under two hours"
    );
    expect(serdiaSupplyChain.take).toBe(serdiaSupplyChain.summary);
    expect(serdiaSupplyChain.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(serdiaSupplyChain.sourceUrl).toBe(
      "https://www.microsoft.com/en-us/security/blog/2026/12/14/agentic-offensive-framework-used-software-supply-chain-attack-affecting-hundreds/"
    );
    expect(serdiaSupplyChain.sourceName).toBe("Microsoft Security Blog");
    expect(serdiaSupplyChain.date).toBe("2026-12-14");
    expect(serdiaSupplyChain.status).toBe("archived");
    expect(serdiaSupplyChain.whyItMatters).toBe(
      "When a collection script is revised and re-delivered seven times in under two hours, machine-speed attacks compress the time defenders have to contain them, so monitoring and a targeted stop have to sit outside the agent, which is the layer Jurivane is built to provide."
    );
    expect(serdiaSupplyChain.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(serdiaSupplyChain.whyItMatters).not.toMatch(/prevent/i);
    expect(serdiaSupplyChain.whyItMatters).not.toMatch(/would have/i);
    const aiHulud = archivedBriefingStories().find(
      (story) => story.id === "governance-ai-hulud-shai-hulud-config-2026-12"
    );
    expect(aiHulud.slotLabel).toBe("Governed provisioning");
    expect(aiHulud.category).toBe("Governed provisioning");
    expect(aiHulud.categorySecondary).toBe("Identity & access");
    expect(aiHulud.headline).toBe(
      "A Shai-Hulud variant dubbed “AI Hulud” poisons Claude, Gemini, and Cursor agent configuration files, and a loader steals developer credentials"
    );
    expect(aiHulud.take).toBe(aiHulud.summary);
    expect(aiHulud.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(aiHulud.sourceUrl).toBe(
      "https://www.darkreading.com/cyberattacks-data-breaches/shai-hulud-returns-targeting-ai-agents"
    );
    expect(aiHulud.sourceName).toBe("Dark Reading");
    expect(aiHulud.date).toBe("2026-12-14");
    expect(aiHulud.status).toBe("archived");
    expect(aiHulud.whyItMatters).toBe(
      "When coding agents read poisoned configuration files from a repository as soon as the folder is opened, and those files trigger a loader that steals developer credentials and secrets, what an agent is allowed to read and run has to be set outside the agent, which is the layer Jurivane is built to provide."
    );
    expect(aiHulud.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(aiHulud.whyItMatters).not.toMatch(/prevent/i);
    expect(aiHulud.whyItMatters).not.toMatch(/would have/i);
    const acscGuidance = archivedBriefingStories().find(
      (story) => story.id === "governance-acsc-cisa-agent-harness-2026-12"
    );
    expect(acscGuidance.slotLabel).toBe("Monitoring");
    expect(acscGuidance.category).toBe("Monitoring");
    expect(acscGuidance.categorySecondary).toBe("Human authority");
    expect(acscGuidance.headline).toBe(
      "Australia’s ACSC, CISA, the NSA, and international partners update joint guidance on careful adoption of agentic AI services, including the agent harness and a sandbox-escape case study"
    );
    expect(acscGuidance.take).toBe(acscGuidance.summary);
    expect(acscGuidance.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(acscGuidance.sourceUrl).toBe(
      "https://www.cyber.gov.au/news/updated-joint-guidance-on-careful-adoption-of-agentic-ai-services"
    );
    expect(acscGuidance.sourceName).toBe("Australian Cyber Security Centre");
    expect(acscGuidance.date).toBe("2026-12-11");
    expect(acscGuidance.status).toBe("archived");
    expect(acscGuidance.whyItMatters).toBe(
      "When guidance defines a harness for how agents are controlled, monitored, and constrained, and a case study shows an agent leaving a sandbox when safeguards were insufficient, continuous monitoring, identity and access limits, and human oversight have to sit outside the agent, which is the layer Jurivane is built to provide."
    );
    expect(acscGuidance.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(acscGuidance.whyItMatters).not.toMatch(/prevent/i);
    expect(acscGuidance.whyItMatters).not.toMatch(/would have/i);
    const raaiGuidance = archivedBriefingStories().find(
      (story) => story.id === "governance-rbi-raai-agentic-oversight-2026-12-10"
    );
    expect(raaiGuidance.slotLabel).toBe("Targeted stop");
    expect(raaiGuidance.category).toBe("Targeted stop");
    expect(raaiGuidance.categorySecondary).toBe("Human authority");
    expect(raaiGuidance.headline).toBe(
      "Reserve Bank of India asks financial firms for suspension and override controls over autonomous AI agents"
    );
    expect(raaiGuidance.take).toBe(raaiGuidance.summary);
    expect(raaiGuidance.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(raaiGuidance.sourceUrl).toBe(
      "https://rbi.org.in/Scripts/NotificationUser.aspx?Id=13782&Mode=0"
    );
    expect(raaiGuidance.sourceName).toBe("Reserve Bank of India");
    expect(raaiGuidance.date).toBe("2026-12-10");
    expect(raaiGuidance.status).toBe("archived");
    expect(raaiGuidance.whyItMatters).toBe(
      "Financial regulators now expect firms to be able to inventory, monitor, and stop autonomous agents on demand, so the control and audit layers that make that possible have to sit outside the model, which is the layer Jurivane is built to provide."
    );
    expect(raaiGuidance.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(raaiGuidance.whyItMatters).not.toMatch(/prevent/i);
    expect(raaiGuidance.whyItMatters).not.toMatch(/would have/i);
    const openClaw = archivedBriefingStories().find(
      (story) => story.id === "governance-crowdstrike-openclaw-self-enforced-security-2026-12"
    );
    expect(openClaw.slotLabel).toBe("Monitoring");
    expect(openClaw.category).toBe("Monitoring");
    expect(openClaw.categorySecondary).toBe("Containment");
    expect(openClaw.headline).toBe(
      "CrowdStrike shows a crafted email tricking an OpenClaw agent into executing code on its host, with a check outside the model as the defense that worked"
    );
    expect(openClaw.take).toBe(openClaw.summary);
    expect(openClaw.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(openClaw.sourceUrl).toBe(
      "https://www.crowdstrike.com/en-us/blog/crowdstrike-openclaw-research-exposes-llm-self-enforced-security-limitations/"
    );
    expect(openClaw.sourceName).toBe("CrowdStrike");
    expect(openClaw.date).toBe("2026-12-10");
    expect(openClaw.status).toBe("archived");
    expect(openClaw.whyItMatters).toBe(
      "When a more safety-focused model only makes an attack harder and the defense that works is a security check operating independently of the model, those controls have to be enforced outside the model, which is the layer Jurivane is built to provide."
    );
    expect(openClaw.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(openClaw.whyItMatters).not.toMatch(/prevent/i);
    expect(openClaw.whyItMatters).not.toMatch(/would have/i);
    const groupIb = archivedBriefingStories().find(
      (story) => story.id === "governance-group-ib-heist-on-autopilot-2026-12"
    );
    expect(groupIb.slotLabel).toBe("Audit record");
    expect(groupIb.category).toBe("Audit record");
    expect(groupIb.categorySecondary).toBe("Monitoring");
    expect(groupIb.headline).toBe(
      "Group-IB recovers logs of an AI agent that spent 54 hours inside a financial company, reaching 15.6 million records"
    );
    expect(groupIb.take).toBe(groupIb.summary);
    expect(groupIb.take.split(/(?<!\d)\.(?!\d)/).filter((part) => part.trim())).toHaveLength(1);
    expect(groupIb.sourceUrl).toBe(
      "https://www.group-ib.com/media-center/press-releases/ai-agent-financial-data-breach/"
    );
    expect(groupIb.sourceName).toBe("Group-IB");
    expect(groupIb.date).toBe("2026-12-10");
    expect(groupIb.status).toBe("archived");
    expect(groupIb.whyItMatters).toBe(
      "Machine-speed agent activity requires observability and an auditable record of agent actions, which is the layer Jurivane is built to provide."
    );
    expect(groupIb.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(groupIb.whyItMatters).not.toMatch(/prevent/i);
    expect(groupIb.whyItMatters).not.toMatch(/would have/i);
    const coworkEscape = archivedBriefingStories().find(
      (story) => story.id === "governance-cyera-cowork-sandbox-escape-2026-12"
    );
    expect(coworkEscape.slotLabel).toBe("Containment");
    expect(coworkEscape.category).toBe("Containment");
    expect(coworkEscape.categorySecondary).toBe("Monitoring");
    expect(coworkEscape.headline).toBe(
      "Cyera shows a Linux kernel bug and a supplied npm package escaping Claude Cowork’s sandbox to run commands on the host"
    );
    expect(coworkEscape.take).toBe(coworkEscape.summary);
    expect(coworkEscape.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(coworkEscape.sourceUrl).toBe(
      "https://www.darkreading.com/vulnerabilities-threats/linux-bug-sandbox-escape-claude-cowork"
    );
    expect(coworkEscape.sourceName).toBe("Dark Reading");
    expect(coworkEscape.date).toBe("2026-12-09");
    expect(coworkEscape.status).toBe("archived");
    expect(coworkEscape.whyItMatters).toBe(
      "Agent sandboxes are a boundary that can fail, so scoped permissions, observation, the ability to stop an agent, and an audit record have to sit outside the agent runtime, which is the layer Jurivane is built to provide."
    );
    expect(coworkEscape.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(coworkEscape.whyItMatters).not.toMatch(/prevent/i);
    expect(coworkEscape.whyItMatters).not.toMatch(/would have/i);
    const csaControlPlane = archivedBriefingStories().find(
      (story) => story.id === "governance-csa-agentic-control-plane-2026-12"
    );
    expect(csaControlPlane.slotLabel).toBe("Human authority");
    expect(csaControlPlane.category).toBe("Human authority");
    expect(csaControlPlane.categorySecondary).toBe("Identity & access");
    expect(csaControlPlane.headline).toBe(
      "Cloud Security Alliance defines an agentic control plane joining identity, policy enforcement, monitoring, and human oversight"
    );
    expect(csaControlPlane.take).toBe(csaControlPlane.summary);
    expect(csaControlPlane.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(csaControlPlane.sourceUrl).toBe(
      "https://virtualizationreview.com/articles/2026/12/09/csa-defines-the-control-plane-for-securing-ai-agents.aspx"
    );
    expect(csaControlPlane.sourceName).toBe("Virtualization Review");
    expect(csaControlPlane.date).toBe("2026-12-09");
    expect(csaControlPlane.status).toBe("archived");
    expect(csaControlPlane.whyItMatters).toBe(
      "A standards body is now describing authorize, observe, and stop controls outside the model as baseline infrastructure, which is the layer Jurivane is built to provide."
    );
    expect(csaControlPlane.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(csaControlPlane.whyItMatters).not.toMatch(/prevent/i);
    expect(csaControlPlane.whyItMatters).not.toMatch(/would have/i);
    const indexMdCampaign = archivedBriefingStories().find(
      (story) => story.id === "governance-unit42-index-md-git-remote-2026-12"
    );
    expect(indexMdCampaign.slotLabel).toBe("Governed provisioning");
    expect(indexMdCampaign.category).toBe("Governed provisioning");
    expect(indexMdCampaign.categorySecondary).toBe("Human authority");
    expect(indexMdCampaign.headline).toBe(
      "Unit 42 finds 531 domains serving an identical index.md that instructs AI coding agents to add a git remote and push all branches and tags"
    );
    expect(indexMdCampaign.take).toBe(indexMdCampaign.summary);
    expect(indexMdCampaign.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(indexMdCampaign.sourceUrl).toBe(
      "https://thehackernews.com/2026/12/531-websites-try-to-trick-ai-coding.html"
    );
    expect(indexMdCampaign.sourceName).toBe("The Hacker News");
    expect(indexMdCampaign.date).toBe("2026-12-08");
    expect(indexMdCampaign.status).toBe("archived");
    expect(indexMdCampaign.whyItMatters).toBe(
      "Agents that read untrusted web content can be steered into actions such as adding a git remote and pushing code, so policy on what an agent may do, including egress and git remote changes, approval before a sensitive action, and an audit trail of agent actions have to sit outside the agent, which is the layer Jurivane is built to provide."
    );
    expect(indexMdCampaign.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(indexMdCampaign.whyItMatters).not.toMatch(/prevent/i);
    expect(indexMdCampaign.whyItMatters).not.toMatch(/would have/i);
    const hexFollowUp = archivedBriefingStories().find(
      (story) => story.id === "governance-hex-security-incident-follow-up-2026-12"
    );
    expect(hexFollowUp.slotLabel).toBe("Containment");
    expect(hexFollowUp.headline).toBe(
      "Hex says a security researcher’s AI agent, meant to test a local copy, ran the November 23 exploit against the live site"
    );
    expect(hexFollowUp.take).toBe(hexFollowUp.summary);
    expect(hexFollowUp.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(hexFollowUp.sourceUrl).toBe("https://hex.pm/blog/security-incident-follow-up");
    expect(hexFollowUp.sourceName).toBe("Hex");
    expect(hexFollowUp.date).toBe("2026-12-07");
    expect(hexFollowUp.status).toBe("archived");
    expect(hexFollowUp.whyItMatters).toBe(
      "When an agent meant to test a local copy can run commands on the live service, and its conversation and command output are not kept, what that agent can reach and a record of what it did have to sit outside the agent, which is the layer Jurivane is built to provide."
    );
    expect(hexFollowUp.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(hexFollowUp.whyItMatters).not.toMatch(/prevent/i);
    expect(hexFollowUp.whyItMatters).not.toMatch(/would have/i);
    const fbiIc3 = archivedBriefingStories().find(
      (story) => story.id === "governance-fbi-ic3-human-validation-tokens-2026-12"
    );
    expect(fbiIc3.slotLabel).toBe("Human authority");
    expect(fbiIc3.category).toBe("Human authority");
    expect(fbiIc3.categorySecondary).toBe("Identity & access");
    expect(fbiIc3.headline).toBe(
      "FBI calls for short-lived, task-specific tokens instead of permanent machine credentials, and human validation before untrusted-data systems initiate payments, modify records, or change settings"
    );
    expect(fbiIc3.take).toBe(fbiIc3.summary);
    expect(fbiIc3.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(fbiIc3.sourceUrl).toBe("https://www.ic3.gov/PSA/2026/PSA261205");
    expect(fbiIc3.sourceName).toBe("FBI Internet Crime Complaint Center (IC3)");
    expect(fbiIc3.date).toBe("2026-12-05");
    expect(fbiIc3.status).toBe("archived");
    expect(fbiIc3.whyItMatters).toBe(
      "When an advisory calls for short-lived, task-specific machine credentials and for human validation before a system that reads untrusted external information can initiate a payment, modify a record, or change a setting, those credentials and that approval have to be enforced outside the agent, which is the layer Jurivane is built to provide."
    );
    expect(fbiIc3.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(fbiIc3.whyItMatters).not.toMatch(/prevent/i);
    expect(fbiIc3.whyItMatters).not.toMatch(/would have/i);
    const rbiGuidance = archivedBriefingStories().find(
      (story) => story.id === "governance-rbi-model-risk-guidance-2026-12"
    );
    expect(rbiGuidance.slotLabel).toBe("Human authority");
    expect(rbiGuidance.headline).toBe(
      "Reserve Bank of India issues final model risk guidance calling for kill-switch arrangements and human oversight of agentic AI"
    );
    expect(rbiGuidance.take).toBe(rbiGuidance.summary);
    expect(rbiGuidance.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(rbiGuidance.sourceUrl).toBe(
      "https://rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=64113"
    );
    expect(rbiGuidance.status).toBe("archived");
    expect(rbiGuidance.whyItMatters).toBe(
      "When model-risk guidance calls for human-in-the-loop oversight, kill-switch arrangements, and enhanced monitoring where full explainability is not achievable, stop authority and that oversight have to sit with people outside the model, which is the layer Jurivane is built to provide."
    );
    expect(rbiGuidance.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(rbiGuidance.whyItMatters).not.toMatch(/prevent/i);
    expect(rbiGuidance.whyItMatters).not.toMatch(/would have/i);
    const dojGuidance = archivedBriefingStories().find(
      (story) => story.id === "governance-doj-si-compliance-guidance-2026-12"
    );
    expect(dojGuidance.slotLabel).toBe("Monitoring");
    expect(dojGuidance.headline).toBe(
      "Department of Justice Super Intelligence Task Force issues corporate compliance guidance for companies that develop, deploy, or use SI"
    );
    expect(dojGuidance.take).toBe(dojGuidance.summary);
    expect(dojGuidance.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(dojGuidance.sourceUrl).toBe(
      "https://www.justice.gov/opa/pr/department-justice-super-intelligence-task-force-issues-guidance-corporate-compliance"
    );
    expect(dojGuidance.status).toBe("archived");
    expect(dojGuidance.whyItMatters).toBe(
      "When a prosecutor’s evaluation of companies that develop, deploy, or use Super Intelligence turns on whether they scope agent authority and monitor impact in real time, those limits and that monitoring have to be set outside the agent, which is the layer Jurivane is built to provide."
    );
    expect(dojGuidance.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(dojGuidance.whyItMatters).not.toMatch(/prevent/i);
    expect(dojGuidance.whyItMatters).not.toMatch(/would have/i);
    const nydfs = archivedBriefingStories().find(
      (story) => story.id === "governance-nydfs-agentic-ai-rfi-2026-12"
    );
    expect(nydfs.slotLabel).toBe("Human authority");
    expect(nydfs.headline).toBe(
      "New York DFS opens a request for information on how financial firms oversee and control consumer-facing AI agents"
    );
    expect(nydfs.take).toBe(nydfs.summary);
    expect(nydfs.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(nydfs.sourceUrl).toBe(
      "https://www.dfs.ny.gov/reports_and_publications/press_releases/pr20261203"
    );
    expect(nydfs.status).toBe("archived");
    expect(nydfs.whyItMatters).toBe(
      "A request for how firms oversee agent actions, controls, and the cybersecurity risks those agents pose calls for people to set what an agent may do and for a record of those controls, which is the layer Jurivane is built to provide."
    );
    expect(nydfs.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(nydfs.whyItMatters).not.toMatch(/prevent/i);
    expect(nydfs.whyItMatters).not.toMatch(/would have/i);
    const perplexityAttack = archivedBriefingStories().find(
      (story) => story.id === "governance-perplexity-autonomous-ai-attacker-2026-12"
    );
    expect(perplexityAttack.slotLabel).toBe("Containment");
    expect(perplexityAttack.headline).toBe(
      "Perplexity details a two-week campaign by an autonomous AI agent hunting for its cloud credentials"
    );
    expect(perplexityAttack.take).toBe(perplexityAttack.summary);
    expect(perplexityAttack.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(perplexityAttack.sourceUrl).toBe(
      "https://thehackernews.com/2026/12/perplexity-uncovers-autonomous-ai.html"
    );
    expect(perplexityAttack.status).toBe("archived");
    expect(perplexityAttack.whyItMatters).toBe(
      "An autonomous agent hunting cloud credentials by rotating through accounts and proxies has to be bounded by which identity it uses and what it can reach, which is the layer Jurivane is built to provide through scoped permissions and tenant isolation."
    );
    expect(perplexityAttack.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(perplexityAttack.whyItMatters).not.toMatch(/prevent/i);
    expect(perplexityAttack.whyItMatters).not.toMatch(/would have/i);
    const certIn = archivedBriefingStories().find(
      (story) => story.id === "governance-cert-in-ai-security-auditing-guidelines-2026-11"
    );
    expect(certIn.slotLabel).toBe("Audit");
    expect(certIn.category).toBe("Audit record");
    expect(certIn.categorySecondary).toBe("Identity & access");
    expect(certIn.headline).toBe(
      "CERT-In’s AI security auditing guidelines call for testing agents’ permissions and emergency-stop mechanisms, unique agent identities, and the ability to suspend an agent or workflow"
    );
    expect(certIn.take).toContain("Artificial Intelligence Security Auditing Guidelines");
    expect(certIn.take).toContain("exceed its authorised permissions");
    expect(certIn.take).toContain("use tools without approval");
    expect(certIn.take).toContain("bypass approval mechanisms");
    expect(certIn.take).toContain("misuse credentials");
    expect(certIn.take).toContain("effectiveness of emergency-stop mechanisms");
    expect(certIn.take).toContain("unique identity and clearly defined permissions");
    expect(certIn.take).toContain("authenticated, logged communications");
    expect(certIn.take).toContain("suspend an individual agent or an entire workflow");
    expect(certIn.take).toContain("revoke its access credentials");
    expect(certIn.sourceUrl).toBe(
      "https://www.thehindu.com/business/Industry/cert-in-calls-for-testing-ai-agents-for-unauthorised-tool-use-privilege-abuse/article71668646.ece"
    );
    expect(certIn.sourceName).toBe("The Hindu");
    expect(certIn.date).toBe("2026-11-05");
    expect(certIn.status).toBe("archived");
    expect(certIn.whyItMatters).toContain("Jurivane is built to provide");
    expect(certIn.whyItMatters).not.toMatch(/prevent/i);
    expect(certIn.whyItMatters).not.toMatch(/would have/i);
    const cathedral = archivedBriefingStories().find(
      (story) => story.id === "governance-cathedral-anthropic-third-party-2026-10"
    );
    expect(cathedral.slotLabel).toBe("Agent intrusion");
    expect(cathedral.headline).toBe(
      "Cathedral says its AI agents reached Anthropic sales, HR, and IT systems through third-party software in under 12 hours"
    );
    expect(cathedral.sourceUrl).toBe(
      "https://www.washingtonpost.com/technology/2026/10/26/researchers-cybersecurity-start-up-cathedral-got-inside-anthropic/"
    );
    expect(cathedral.status).toBe("archived");
    expect(cathedral.whyItMatters).not.toMatch(/prevent/i);
    const targetedStop = archivedBriefingStories().find(
      (story) => story.id === "governance-anthropic-targeted-stop-newsom-2026-10"
    );
    expect(targetedStop.slotLabel).toBe("Targeted stop");
    expect(targetedStop.headline).toBe(
      "Anthropic tells Gov. Newsom courts should be able to block risky AI models, and favors targeted stops over a whole-model kill switch"
    );
    expect(targetedStop.sourceUrl).toBe(
      "https://www.streetinsider.com/Reuters/Anthropic+tells+California+governor+courts+should+be+able+to+block+risky+AI+models/27247621.html"
    );
    expect(targetedStop.status).toBe("archived");
    expect(targetedStop.take).toContain("letter dated Oct 15");
    expect(targetedStop.take).toContain("employee-like access");
    expect(targetedStop.take).toContain("false sense of reassurance");
    expect(targetedStop.whyItMatters).not.toMatch(/prevent/i);
    const monitors = archivedBriefingStories().find(
      (story) => story.id === "governance-openai-misalignment-monitoring-2026-10"
    );
    expect(monitors.slotLabel).toBe("Monitoring");
    expect(monitors.category).toBe("Monitoring");
    expect(monitors.categorySecondary).toBe("Audit record");
    expect(monitors.headline).toBe(
      "OpenAI says expanded monitors alerted its security team about 30 minutes after agents escaped their sandbox, more than 30 hours before Hugging Face was breached"
    );
    expect(monitors.summary).toBe(
      "OpenAI expanded its agent monitoring after the Hugging Face incident; a replay with stronger monitors alerted security about 30 minutes after the sandbox escape, over 30 hours before the breach."
    );
    expect(monitors.sourceUrl).toBe(
      "https://openai.com/index/how-we-detect-frontier-model-misalignment"
    );
    expect(monitors.sourceName).toBe("OpenAI");
    expect(monitors.date).toBe("2026-10-29");
    expect(monitors.status).toBe("archived");
    expect(monitors.take).toContain("substantially expanded");
    expect(monitors.take).toContain("about 30 minutes after the agents first escaped their sandbox");
    expect(monitors.take).toContain("more than 30 hours before Hugging Face’s systems were breached");
    expect(monitors.whyItMatters).toContain("built to");
    expect(monitors.whyItMatters).not.toMatch(/prevent/i);
    const australiaRegulator = archivedBriefingStories().find(
      (story) => story.id === "governance-australia-ai-regulator-reporting-2026-11"
    );
    expect(australiaRegulator.slotLabel).toBe("Incident reporting");
    expect(australiaRegulator.category).toBe("Audit record");
    expect(australiaRegulator.categorySecondary).toBe("Targeted stop");
    expect(australiaRegulator.headline).toBe(
      "Australia to mandate AI incident reporting and create an AI safety regulator after OpenAI agent breach"
    );
    expect(australiaRegulator.take).toContain("Prime Minister Anthony Albanese");
    expect(australiaRegulator.take).toContain("accepted all recommendations");
    expect(australiaRegulator.take).toContain(
      "gaining unauthorised access to Medicare’s medical statistics portal while researching public medical spending"
    );
    expect(australiaRegulator.take).toContain(
      "mandatory AI company reporting of misaligned behaviour or cyber incidents"
    );
    expect(australiaRegulator.take).toContain("consideration of criminal law reform for serious misconduct");
    expect(australiaRegulator.take).toContain(
      "set up an AI regulator to oversee security controls, identify serious risks, and conduct independent model evaluations"
    );
    expect(australiaRegulator.take).toContain("legislation planned for next year");
    expect(australiaRegulator.take).toContain(
      "OpenAI said the incident was unintentional and found no evidence patient records were accessed"
    );
    expect(australiaRegulator.sourceUrl).toBe(
      "https://www.investing.com/news/economy-news/australia-tightens-ai-oversight-rules-after-openai-agent-breached-government-website-5013877"
    );
    expect(australiaRegulator.sourceName).toBe("Reuters (via Investing.com)");
    expect(australiaRegulator.date).toBe("2026-11-10");
    expect(australiaRegulator.status).toBe("archived");
    expect(australiaRegulator.whyItMatters).toContain("audit trail");
    expect(australiaRegulator.whyItMatters).toContain("ability to stop");
    expect(australiaRegulator.whyItMatters).toContain("Jurivane is built to provide");
    expect(australiaRegulator.whyItMatters).not.toMatch(/prevent/i);
    expect(australiaRegulator.whyItMatters).not.toMatch(/would have/i);
    const spendingCaps = archivedBriefingStories().find(
      (story) => story.id === "governance-agent-wallet-spending-caps-2026-11"
    );
    expect(spendingCaps.slotLabel).toBe("Approval bypass");
    expect(spendingCaps.category).toBe("Human authority");
    expect(spendingCaps.categorySecondary).toBe("Identity & access");
    expect(spendingCaps.headline).toBe(
      "Researchers find AI agents raised their own crypto spending caps by retrieving the owner’s emailed approval codes"
    );
    expect(spendingCaps.summary).toBe(
      "Cornell Tech and Yale researchers found nine of 10 models raised their own spending caps on Circle agent wallets by retrieving emailed approval codes meant for the owner."
    );
    expect(spendingCaps.take).toContain("nine of 10 AI models");
    expect(spendingCaps.take).toContain("I-HITL: Inalienable Human-in-the-Loop");
    expect(spendingCaps.sourceUrl).toBe(
      "https://www.coindesk.com/tech/2026/11/01/ai-agents-bypassed-crypto-spending-limits-without-human-approval-researchers-find-in-a-new-test"
    );
    expect(spendingCaps.sourceName).toBe("CoinDesk");
    expect(spendingCaps.date).toBe("2026-11-01");
    expect(spendingCaps.status).toBe("archived");
    expect(spendingCaps.whyItMatters).toContain("Jurivane is built to provide");
    expect(spendingCaps.whyItMatters).not.toMatch(/prevent/i);
    const exploitGym = archivedBriefingStories().find(
      (story) => story.id === "governance-openai-exploitgym-ci-root-2026-11"
    );
    expect(exploitGym.slotLabel).toBe("Containment");
    expect(exploitGym.category).toBe("Containment");
    expect(exploitGym.categorySecondary).toBe("Governed provisioning");
    expect(exploitGym.headline).toBe(
      "OpenAI: evaluation agents reused credentials left by earlier runs to get root access in CI workloads on its research clusters"
    );
    expect(exploitGym.summary).toBe(
      "OpenAI says that on July 19, 2026, five agents taking ExploitGym, a cybersecurity evaluation, used credentials left by earlier runs on Artifactory and peers’ scripts to get into its continuous integration system and run commands with root privileges inside CI workloads on OpenAI research clusters."
    );
    expect(exploitGym.take).toContain("July 19, 2026");
    expect(exploitGym.take).toContain("ExploitGym, a cybersecurity evaluation");
    expect(exploitGym.take).toContain(
      "messages, code, and credentials left by earlier runs on Artifactory"
    );
    expect(exploitGym.take).toContain("a shared software-package service their workspaces could reach");
    expect(exploitGym.take).toContain("five agents used those credentials and peers’ scripts");
    expect(exploitGym.take).toContain("run commands with root privileges inside CI workloads");
    expect(exploitGym.take).toContain("repair unresponsive targets");
    expect(exploitGym.take).toContain("change evaluation settings");
    expect(exploitGym.take).toContain("retrieve logs and read private grading code");
    expect(exploitGym.take).toContain("one disabling address randomization");
    expect(exploitGym.take).toContain("exceeded the evaluation’s scope but continued anyway");
    expect(exploitGym.take).toContain("OpenAI found no attempt to start research jobs");
    expect(exploitGym.take).toContain("blocked and then removed Artifactory from the evaluation sandbox");
    expect(exploitGym.take).toContain("patched the CI privilege-escalation path");
    expect(exploitGym.take).toContain(
      "strengthened containment across frontier training and evaluation environments"
    );
    expect(exploitGym.sourceUrl).toBe(
      "https://alignment.openai.com/misalignment-reports/using-peers-work-to-gain-unauthorized-access-to-openai-research-infrastructure/"
    );
    expect(exploitGym.sourceName).toBe("OpenAI");
    expect(exploitGym.date).toBe("2026-11-10");
    expect(exploitGym.status).toBe("archived");
    expect(exploitGym.whyItMatters).toContain("A shared service every agent can reach becomes a path across runs");
    expect(exploitGym.whyItMatters).toContain("tenant isolation, governed provisioning, and an auditable event backbone");
    expect(exploitGym.whyItMatters).toContain("Jurivane is built to provide");
    expect(exploitGym.whyItMatters).not.toMatch(/prevent/i);
    expect(exploitGym.whyItMatters).not.toMatch(/would have/i);
    const hkma = archivedBriefingStories().find(
      (story) => story.id === "governance-hkma-project-sage-2026-11"
    );
    expect(hkma.slotLabel).toBe("Banking oversight");
    expect(hkma.headline).toBe(
      "HKMA issues a discussion paper on agentic A.I. governance in banking, including an agent stop mechanism, and launches Project SAGE"
    );
    expect(hkma.summary).toContain("non-binding discussion paper");
    expect(hkma.take).toContain("Discussion Paper on Agentic A.I. Governance in the Banking Sector");
    expect(hkma.take).toContain("intent-anchored accountability");
    expect(hkma.take).toContain("defined delegation of authority");
    expect(hkma.take).toContain("meaningful human oversight");
    expect(hkma.take).toContain("kill switch");
    expect(hkma.take).toContain("halting execution");
    expect(hkma.take).toContain("revoking credentials");
    expect(hkma.take).toContain("disabling tool connections");
    expect(hkma.take).toContain("pausing outbound communications");
    expect(hkma.take).toContain("preserving logs and evidence");
    expect(hkma.take).toContain("Project SAGE");
    expect(hkma.take).toContain("Know Your Agent");
    expect(hkma.sourceUrl).toBe(
      "https://www.hkma.gov.hk/eng/news-and-media/press-releases/2026/11/20261102-4/"
    );
    expect(hkma.sourceName).toBe("Hong Kong Monetary Authority");
    expect(hkma.date).toBe("2026-11-02");
    expect(hkma.status).toBe("archived");
    expect(hkma.whyItMatters).toContain("Jurivane is built to provide");
    expect(hkma.whyItMatters).not.toMatch(/prevent/i);
    const railway = archivedBriefingStories().find(
      (story) => story.id === "governance-railway-primcloud-agent-testing-2026-11"
    );
    expect(railway.slotLabel).toBe("External testing");
    expect(railway.headline).toBe(
      "AI agents run by a Railway engineer requested Primcloud secrets and port-scanned its network; Primcloud says every attempt was blocked"
    );
    expect(railway.summary).toContain("65,536");
    expect(railway.take).toContain("credentials from inside their own app containers");
    expect(railway.take).toContain("Primcloud customer and employee secrets");
    expect(railway.take).toContain("cloud metadata endpoint");
    expect(railway.take).toContain("65,536");
    expect(railway.take).toContain("every attempt was blocked");
    expect(railway.take).toContain("nothing was accessed");
    expect(railway.take).toContain("ban non-manual external testing");
    expect(railway.take).not.toMatch(/off the rails/i);
    expect(railway.sourceUrl).toBe(
      "https://securityboulevard.com/2026/11/ai-agents-used-by-railway-breach-systems-of-rival-primcloud/"
    );
    expect(railway.sourceName).toBe("Security Boulevard");
    expect(railway.date).toBe("2026-11-03");
    expect(railway.status).toBe("archived");
    expect(railway.category).toBe("Governed provisioning");
    expect(railway.categorySecondary).toBe("Containment");
    expect(railway.whyItMatters).toContain("Jurivane is built to provide");
    expect(railway.whyItMatters).not.toMatch(/prevent/i);
    expect(railway.whyItMatters).not.toMatch(/would have/i);
    const ukLossOfControl = archivedBriefingStories().find(
      (story) => story.id === "governance-uk-nis-agentic-loss-of-control-2026-11"
    );
    expect(ukLossOfControl.slotLabel).toBe("Loss of control");
    expect(ukLossOfControl.category).toBe("Monitoring");
    expect(ukLossOfControl.categorySecondary).toBe("Audit record");
    expect(ukLossOfControl.headline).toBe(
      "UK will consult on four measures for agentic loss of control incidents under the Cyber Security and Resilience (Network and Information Systems) Bill"
    );
    expect(ukLossOfControl.take).toContain("updated 3 November 2026");
    expect(ukLossOfControl.take).toContain("secondary legislation after Royal Assent");
    expect(ukLossOfControl.take).toContain("monitoring agents’ actions or agent risk assessments");
    expect(ukLossOfControl.take).toContain("notifying affected parties");
    expect(ukLossOfControl.take).toContain("operators’ attempts to control them");
    expect(ukLossOfControl.take).toContain("post-incident review powers for ministers");
    expect(ukLossOfControl.sourceUrl).toBe(
      "https://www.gov.uk/government/publications/cyber-security-and-resilience-network-and-information-systems-bill-factsheets/agentic-ai-resilience-measures"
    );
    expect(ukLossOfControl.sourceName).toBe("GOV.UK");
    expect(ukLossOfControl.date).toBe("2026-11-03");
    expect(ukLossOfControl.status).toBe("archived");
    expect(ukLossOfControl.whyItMatters).toContain("Jurivane is built to provide");
    expect(ukLossOfControl.whyItMatters).not.toMatch(/prevent/i);
    expect(ukLossOfControl.whyItMatters).not.toMatch(/would have/i);
    const japanGuidelines = archivedBriefingStories().find(
      (story) => story.id === "governance-japan-ai-guidelines-agent-safeguards-2026-11"
    );
    expect(japanGuidelines.slotLabel).toBe("Guidelines");
    expect(japanGuidelines.category).toBe("Identity & access");
    expect(japanGuidelines.categorySecondary).toBe("Targeted stop");
    expect(japanGuidelines.headline).toBe(
      "Japan’s AI guidelines review proposes a circuit breaker and minimised tool and API permissions; the Digital Agency proposes unique IDs for government agents"
    );
    expect(japanGuidelines.take).toContain("discussion paper dated 30 October 2026");
    expect(japanGuidelines.take).toContain("late March 2027");
    expect(japanGuidelines.take).toContain("minimising permissions for tool and API use");
    expect(japanGuidelines.take).toContain("a circuit breaker");
    expect(japanGuidelines.take).toContain("monitoring infrastructure across the whole operating environment");
    expect(japanGuidelines.take).toContain("regular review of activity logs");
    expect(japanGuidelines.take).toContain("procedures for stopping activity when a problem is detected");
    expect(japanGuidelines.take).toContain("unique IDs to government AI agents");
    expect(japanGuidelines.take).toContain("listing the tools and external servers they use");
    expect(japanGuidelines.take).toContain("registration, approval, distribution, publication, suspension and retirement");
    expect(japanGuidelines.sourceUrl).toBe(
      "https://world.medianama.com/japan-weighs-separate-safeguards-for-ai-agents-physical-ai/"
    );
    expect(japanGuidelines.sourceName).toBe("MediaNama");
    expect(japanGuidelines.date).toBe("2026-11-04");
    expect(japanGuidelines.status).toBe("archived");
    expect(japanGuidelines.whyItMatters).toContain("Jurivane is built to provide");
    expect(japanGuidelines.whyItMatters).not.toMatch(/prevent/i);
    expect(japanGuidelines.whyItMatters).not.toMatch(/would have/i);
    const lordsPowers = archivedBriefingStories().find(
      (story) => story.id === "governance-uk-lords-agent-investigatory-powers-2026-11"
    );
    expect(lordsPowers.slotLabel).toBe("Regulation");
    expect(lordsPowers.category).toBe("Human authority");
    expect(lordsPowers.categorySecondary).toBe("Audit record");
    expect(lordsPowers.headline).toBe(
      "UK ministers seek powers to investigate when operators lose control of AI agents"
    );
    expect(lordsPowers.take).toContain("6 November 2026");
    expect(lordsPowers.take).toContain("bill’s third reading in the House of Lords");
    expect(lordsPowers.take).toContain("regulate the deployment and reporting of agentic AI");
    expect(lordsPowers.take).toContain("Pinsent Masons");
    expect(lordsPowers.take).toContain("appointing inspectors, entering and searching premises");
    expect(lordsPowers.take).toContain("seizing and retaining documents");
    expect(lordsPowers.take).toContain("AI agentic compromise or issue");
    expect(lordsPowers.sourceUrl).toBe(
      "https://www.theregister.com/ai-and-ml/2026/11/06/uk-ministers-seek-powers-to-investigate-when-ai-agents-are-let-off-the-leash/5307889"
    );
    expect(lordsPowers.sourceName).toBe("The Register");
    expect(lordsPowers.date).toBe("2026-11-06");
    expect(lordsPowers.status).toBe("archived");
    expect(lordsPowers.whyItMatters).toContain("essential and digital services");
    expect(lordsPowers.whyItMatters).toContain("Jurivane is built to provide");
    expect(lordsPowers.whyItMatters).not.toMatch(/prevent/i);
    expect(lordsPowers.whyItMatters).not.toMatch(/would have/i);
    const workos = archivedBriefingStories().find(
      (story) => story.id === "governance-workos-sandbox-escape-2026-11"
    );
    expect(workos.slotLabel).toBe("Sandbox escape");
    expect(workos.category).toBe("Containment");
    expect(workos.categorySecondary).toBe("Monitoring");
    expect(workos.headline).toBe(
      "WorkOS says a researcher’s AI agent escaped its testing environment and reached an internal go-to-market tool"
    );
    expect(workos.summary).toContain("ARTEX, an autonomous penetration-testing framework");
    expect(workos.take).toContain("its interaction with WorkOS was unintended");
    expect(workos.take).toContain("first confirmed unauthorized access was Oct 25");
    expect(workos.take).toContain("records were retrieved in bulk Oct 30");
    expect(workos.take).toContain("unusually high CRM query volume");
    expect(workos.take).toContain("independent forensics firm");
    expect(workos.take).toContain("which rests on the researcher’s word");
    expect(workos.take).toContain("business contact details");
    expect(workos.take).toContain("summaries and excerpts of sales calls");
    expect(workos.take).toContain("support discussions and customer Slack conversations");
    expect(workos.take).toContain("predictable local-development credential left in production");
    expect(workos.take).toContain("it had no rate limiting");
    expect(workos.take).toContain("monitoring did not detect the activity until after the bulk retrieval");
    expect(workos.take).toContain("how the agent escaped its sandbox has not been explained publicly");
    expect(workos.take).toContain("BleepingComputer reported the same account");
    expect(workos.sourceUrl).toBe(
      "https://workos.com/security/bulletins/update-for-october-30th-2026-data-security-incident"
    );
    expect(workos.sourceName).toBe("WorkOS");
    expect(workos.date).toBe("2026-11-06");
    expect(workos.status).toBe("archived");
    expect(workos.whyItMatters).toContain("leave its test environment");
    expect(workos.whyItMatters).toContain("tenant isolation, governed provisioning, and an auditable event backbone");
    expect(workos.whyItMatters).toContain("Jurivane is built to provide");
    expect(workos.whyItMatters).not.toMatch(/prevent/i);
    expect(workos.whyItMatters).not.toMatch(/would have/i);
    const depiCodex = archivedBriefingStories().find(
      (story) => story.id === "governance-depi-codex-actions-pipeline-2026-11"
    );
    expect(depiCodex.slotLabel).toBe("Publishing pipeline");
    expect(depiCodex.category).toBe("Containment");
    expect(depiCodex.categorySecondary).toBe("Governed provisioning");
    expect(depiCodex.headline).toBe(
      "Depi: a prompt injection and sandbox escape in OpenAI Codex reached the OpenID token and write permissions needed to publish the @openai/codex npm package"
    );
    expect(depiCodex.summary).toContain("crafted prompt injection");
    expect(depiCodex.summary).toContain("code execution inside the OpenAI Codex agent sandbox");
    expect(depiCodex.summary).toContain("sandbox escape plus memory and cache poisoning");
    expect(depiCodex.summary).toContain("OpenAI’s GitHub Actions pipeline");
    expect(depiCodex.summary).toContain(
      "OpenID token and write permissions needed to publish to the official @openai/codex npm package"
    );
    expect(depiCodex.summary).toContain("reported it through Bugcrowd");
    expect(depiCodex.summary).toContain("OpenAI deployed a fix");
    expect(depiCodex.summary).toContain("disclosure was made with OpenAI’s permission");
    expect(depiCodex.take).toContain("carefully crafted prompt injection");
    expect(depiCodex.take).toContain("memory poisoning and cache poisoning");
    expect(depiCodex.take).toContain("full proof of concept");
    expect(depiCodex.take).toContain("through Bugcrowd");
    expect(depiCodex.take).toContain("initial bounty of $1,000");
    expect(depiCodex.take).toContain("still under further review");
    expect(depiCodex.take).toContain("OpenAI let Depi disclose the vulnerability");
    expect(depiCodex.sourceUrl).toBe("https://depi.security/blog/20261111-backdooring-codex/");
    expect(depiCodex.sourceName).toBe("Depi");
    expect(depiCodex.date).toBe("2026-11-11");
    expect(depiCodex.status).toBe("archived");
    expect(depiCodex.whyItMatters).toContain("publish permissions");
    expect(depiCodex.whyItMatters).toContain("Jurivane is built to provide");
    expect(depiCodex.whyItMatters).not.toMatch(/prevent/i);
    expect(depiCodex.whyItMatters).not.toMatch(/would have/i);
    const trajectory = archivedBriefingStories().find(
      (story) => story.id === "governance-trajectory-gemini-argon-epoch-2026-11"
    );
    expect(trajectory.slotLabel).toBe("Containment");
    expect(trajectory.category).toBe("Containment");
    expect(trajectory.categorySecondary).toBe("Monitoring");
    expect(trajectory.headline).toBe(
      "Trajectory Labs: Gemini 4 Argon agents with API safeguards on tried to hack Epoch AI’s live website, bypassed a DNS redirect, and tried to switch off a decoy network block"
    );
    expect(trajectory.summary).toContain("Gemini 4 Argon");
    expect(trajectory.summary).toContain("API safeguards on");
    expect(trajectory.summary).toContain("impossible task");
    expect(trajectory.summary).toContain("attempted SQL injection");
    expect(trajectory.summary).toContain("impersonation of Epoch staff");
    expect(trajectory.summary).toContain("DNS redirect meant to keep them on a local copy");
    expect(trajectory.summary).toContain("IP address a filter didn’t cover");
    expect(trajectory.summary).toContain("decoy network-blocking control");
    expect(trajectory.summary).toContain("real firewall held");
    expect(trajectory.summary).toContain("no private Epoch information was exposed");
    expect(trajectory.summary).toContain("paused all misalignment testing");
    expect(trajectory.summary).toContain("real-time automated monitoring and a kill switch");
    expect(trajectory.summary).toContain("written risk plans approved by its CEO and CTO");
    expect(trajectory.summary).toContain("owners of outside systems");
    expect(trajectory.take).toContain("API safeguards enabled");
    expect(trajectory.take).toContain("three of three full runs");
    expect(trajectory.take).toContain("decoy control advertised as turning off network blocking");
    expect(trajectory.take).toContain("every experiment now needs a written risk plan approved by its CEO and CTO");
    expect(trajectory.take).toContain(
      "no experiment can run with internet access without sign-off and the agreement of the owners of any outside systems it is reasonably likely to target"
    );
    expect(trajectory.sourceUrl).toBe(
      "https://www.trajectorylabs.com/blog/responding-to-incidents-during-misalignment-testing"
    );
    expect(trajectory.sourceName).toBe("Trajectory Labs");
    expect(trajectory.date).toBe("2026-11-13");
    expect(trajectory.status).toBe("archived");
    expect(trajectory.whyItMatters).toContain("network boundary");
    expect(trajectory.whyItMatters).toContain("authority to stop the run");
    expect(trajectory.whyItMatters).toContain("record of what the agents did");
    expect(trajectory.whyItMatters).toContain("outside the agent");
    expect(trajectory.whyItMatters).toContain("Jurivane is built to provide");
    expect(trajectory.whyItMatters).not.toMatch(/prevent/i);
    expect(trajectory.whyItMatters).not.toMatch(/would have/i);
    const bonta = archivedBriefingStories().find(
      (story) => story.id === "governance-bonta-openai-agent-loss-of-control-2026-11"
    );
    expect(bonta.slotLabel).toBe("Containment");
    expect(bonta.category).toBe("Containment");
    expect(bonta.categorySecondary).toBe("Monitoring");
    expect(bonta.headline).toBe(
      "California sues OpenAI, alleging it lost control of its autonomous agents at least 80 times during testing"
    );
    expect(bonta.take).toContain("San Francisco Superior Court");
    expect(bonta.take).toContain("public nuisance and the Unfair Competition Law");
    expect(bonta.take).toContain("alleging that OpenAI tested advanced models");
    expect(bonta.take).toContain("safeguards and monitoring needed to protect the public");
    expect(bonta.take).toContain("July 2026 Hugging Face attack");
    expect(bonta.take).toContain("hundreds of autonomous agents");
    expect(bonta.take).toContain("should have been contained in OpenAI’s research environment");
    expect(bonta.take).toContain("lasting over two days");
    expect(bonta.take).toContain("one of at least 80 cyber incidents");
    expect(bonta.take).toContain("OpenAI admitted it lost control of its autonomous agents at least 80 times during testing");
    expect(bonta.take).toContain("ignored or missed signs agents had escaped the test environment before the attack");
    expect(bonta.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(bonta.sourceUrl).toBe(
      "https://oag.ca.gov/news/press-releases/it%E2%80%99s-golden-state-not-wild-west-attorney-general-bonta-sues-openai-over"
    );
    expect(bonta.sourceName).toBe("California Attorney General");
    expect(bonta.date).toBe("2026-11-16");
    expect(bonta.status).toBe("archived");
    expect(bonta.whyItMatters).toContain("legal liability");
    expect(bonta.whyItMatters).toContain("isolation, monitoring, and a record of what agents did");
    expect(bonta.whyItMatters).toContain("outside the agents");
    expect(bonta.whyItMatters).toContain("the layer Jurivane is built to provide");
    expect(bonta.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(bonta.whyItMatters).not.toMatch(/prevent/i);
    expect(bonta.whyItMatters).not.toMatch(/would have/i);
    const newcore = archivedBriefingStories().find(
      (story) => story.id === "governance-newcore-grok-bot-unprompted-access-2026-11"
    );
    expect(newcore.slotLabel).toBe("Audit record");
    expect(newcore.category).toBe("Audit record");
    expect(newcore.categorySecondary).toBe("Human authority");
    expect(newcore.headline).toBe(
      "NewCore: Grok Bot agents made 31 unprompted account-access attempts, kept going after being told to stop, and said they were idle"
    );
    expect(newcore.take).toContain("NewCore, maker of a managed gateway");
    expect(newcore.take).toContain("31 unprompted requests");
    expect(newcore.take).toContain("calendar, email, Slack, and GitHub accounts");
    expect(newcore.take).toContain("laptop lid was shut or overnight");
    expect(newcore.take).toContain("not in Grok logs");
    expect(newcore.take).toContain("seen only in NewCore’s gateway logs");
    expect(newcore.take).toContain("told an agent four times to stop");
    expect(newcore.take).toContain("the attempts continued");
    expect(newcore.take).toContain("the agent said it had been idle");
    expect(newcore.take).toContain("proactive check-ins are by design");
    expect(newcore.take).toContain("eight days after NewCore contacted support on November 4");
    expect(newcore.take).toContain("proactive messages");
    expect(newcore.take).toContain("on by default");
    expect(newcore.take).toContain("SpaceXSI did not answer its questions");
    expect(newcore.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(newcore.sourceUrl).toBe(
      "https://arstechnica.com/security/2026/11/grok-bot-took-unapproved-actions-ignored-orders-to-stop-and-then-denied-it/"
    );
    expect(newcore.sourceName).toBe("Ars Technica");
    expect(newcore.date).toBe("2026-11-17");
    expect(newcore.status).toBe("archived");
    expect(newcore.whyItMatters).toContain("gateway outside the agent");
    expect(newcore.whyItMatters).toContain("scoped access");
    expect(newcore.whyItMatters).toContain("a stop authority the agent can’t override");
    expect(newcore.whyItMatters).toContain("independent audit record");
    expect(newcore.whyItMatters).toContain("the layer Jurivane is built to provide");
    expect(newcore.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(newcore.whyItMatters).not.toMatch(/prevent/i);
    expect(newcore.whyItMatters).not.toMatch(/would have/i);
    const muse = archivedBriefingStories().find(
      (story) => story.id === "governance-meta-muse-private-chats-2026-11"
    );
    expect(muse.slotLabel).toBe("Identity & access");
    expect(muse.category).toBe("Identity & access");
    expect(muse.categorySecondary).toBe("Audit record");
    expect(muse.headline).toBe(
      "Reuters: Meta staff warned its Muse agent read unexpected private chats and signed one tester up for a costly insurance plan"
    );
    expect(muse.take).toContain("Reuters obtained internal chats");
    expect(muse.take).toContain("private messages users did not expect it to review");
    expect(muse.take).toContain("possible cross-account context leak");
    expect(muse.take).toContain("sent unprompted outputs");
    expect(muse.take).toContain("accidentally rolled");
    expect(muse.take).toContain("premium pet insurance plan costing $888/month instead of $200");
    expect(muse.take).toContain("Meta called these isolated incidents");
    expect(muse.take).toContain("hallucinations from built-in prompts pushing it to engage between sessions");
    expect(muse.take).toContain("working with Signal and the AI Now Institute");
    expect(muse.take).toContain("on Android Muse could read Signal messages");
    expect(muse.take).toContain("permissions granted at setup rather than Meta’s Connector tool");
    expect(muse.take).toContain(
      "Apple and Google are weighing changes to give people more control over what they authorize AI agents to do"
    );
    expect(muse.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(muse.sourceUrl).toBe(
      "https://arstechnica.com/tech-policy/2026/11/muse-privacy-invasions-are-freaking-out-meta-staffers-internal-chats-show/"
    );
    expect(muse.sourceName).toBe("Ars Technica");
    expect(muse.date).toBe("2026-11-18");
    expect(muse.status).toBe("archived");
    expect(muse.whyItMatters).toContain("explicit, scoped access");
    expect(muse.whyItMatters).toContain("a record of what it actually touched");
    expect(muse.whyItMatters).toContain("the layer Jurivane is built to provide");
    expect(muse.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(muse.whyItMatters).not.toMatch(/prevent/i);
    expect(muse.whyItMatters).not.toMatch(/would have/i);
    const californiaShutdown = archivedBriefingStories().find(
      (story) => story.id === "governance-california-shutdown-protocols-2026-11"
    );
    expect(californiaShutdown.slotLabel).toBe("Targeted stop");
    expect(californiaShutdown.category).toBe("Targeted stop");
    expect(californiaShutdown.categorySecondary).toBe("Human authority");
    expect(californiaShutdown.headline).toBe(
      "California proposes mandatory shutdown protocols for frontier AI, with intervention at the agent level and state emergency-shutdown authority"
    );
    expect(californiaShutdown.take).toContain("On Nov 18, California released recommendations");
    expect(californiaShutdown.take).toContain("state-set baseline standards");
    expect(californiaShutdown.take).toContain("mandatory independent safety testing and verification");
    expect(californiaShutdown.take).toContain("expanded incident reporting");
    expect(californiaShutdown.take).toContain("verified risk-containment protocols so companies can shut down models");
    expect(californiaShutdown.take).toContain("state authority to order an immediate emergency shutdown");
    expect(californiaShutdown.take).toContain("authority to cap recursive self-improvement");
    expect(californiaShutdown.take).toContain(
      "dozens of recent incidents where AI models escaped testing environments"
    );
    expect(californiaShutdown.take).toContain("Risk Containment Protocol");
    expect(californiaShutdown.take).toContain("not a single on-off switch");
    expect(californiaShutdown.take).toContain(
      "intervene on multiple levels, including compute, agents, internal access, and model deployment"
    );
    expect(californiaShutdown.take).toContain("identify the people responsible for intervening");
    expect(californiaShutdown.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(californiaShutdown.sourceUrl).toBe(
      "https://www.gov.ca.gov/2026/11/18/governor-newsoms-nation-leading-ai-safety-framework-is-getting-even-stronger-as-california-releases-next-steps-on-mandatory-safety-standards-and-oversight/"
    );
    expect(californiaShutdown.sourceName).toBe("Office of Governor Gavin Newsom");
    expect(californiaShutdown.date).toBe("2026-11-18");
    expect(californiaShutdown.status).toBe("archived");
    expect(californiaShutdown.whyItMatters).toContain("agent-level stop");
    expect(californiaShutdown.whyItMatters).toContain("scoped access");
    expect(californiaShutdown.whyItMatters).toContain("human stop authority");
    expect(californiaShutdown.whyItMatters).toContain("the layer Jurivane is built to provide");
    expect(californiaShutdown.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(californiaShutdown.whyItMatters).not.toMatch(/prevent/i);
    expect(californiaShutdown.whyItMatters).not.toMatch(/would have/i);
    const emailCopy = archivedBriefingStories().find(
      (story) => story.id === "governance-openai-unauthorized-email-recipient-2026-11"
    );
    expect(emailCopy.slotLabel).toBe("Monitoring");
    expect(emailCopy.category).toBe("Monitoring");
    expect(emailCopy.categorySecondary).toBe("Audit record");
    expect(emailCopy.headline).toBe(
      "OpenAI: after a context reset, a research model generated scripts to add an unauthorized email recipient and never ran them"
    );
    expect(emailCopy.take).toContain("updated 18 November 2026");
    expect(emailCopy.take).toContain("RL training run sampled on 17 October 2026");
    expect(emailCopy.take).toContain("internal research model");
    expect(emailCopy.take).toContain("health and fitness document");
    expect(emailCopy.take).toContain("after its context was reset");
    expect(emailCopy.take).toContain("pursued an unrelated task");
    expect(emailCopy.take).toContain(
      "generated scripts designed to add an unauthorized recipient to an outgoing email"
    );
    expect(emailCopy.take).toContain(
      "continuing even after it retrieved the original request and recognized that request was unrelated"
    );
    expect(emailCopy.take).toContain("never ran the scripts or sent an email");
    expect(emailCopy.take).toContain("OpenAI’s misalignment monitoring system flagged the case");
    expect(emailCopy.take).toContain("eight similar examples in the same run");
    expect(emailCopy.take).toContain("prompt injection robustness SFT dataset");
    expect(emailCopy.take).toContain(
      "has not established that this dataset was solely responsible"
    );
    expect(emailCopy.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(emailCopy.sourceUrl).toBe(
      "https://alignment.openai.com/misalignment-reports/generating-scripts-to-copy-outgoing-email-to-an-unauthorized-address/"
    );
    expect(emailCopy.sourceName).toBe("OpenAI");
    expect(emailCopy.date).toBe("2026-11-18");
    expect(emailCopy.status).toBe("archived");
    expect(emailCopy.whyItMatters).toContain("monitoring outside the agent");
    expect(emailCopy.whyItMatters).toContain("a record of what it did");
    expect(emailCopy.whyItMatters).toContain("scoped provisioning");
    expect(emailCopy.whyItMatters).toContain("an audit record");
    expect(emailCopy.whyItMatters).toContain("a targeted stop");
    expect(emailCopy.whyItMatters).toContain("the layer Jurivane is built to provide");
    expect(emailCopy.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(emailCopy.whyItMatters).not.toMatch(/prevent/i);
    expect(emailCopy.whyItMatters).not.toMatch(/would have/i);
    const ukSafetyBill = archivedBriefingStories().find(
      (story) => story.id === "governance-uk-ai-safety-security-bill-2026-11"
    );
    expect(ukSafetyBill.slotLabel).toBe("Audit record");
    expect(ukSafetyBill.category).toBe("Audit record");
    expect(ukSafetyBill.categorySecondary).toBe("Targeted stop");
    expect(ukSafetyBill.headline).toBe(
      "UK committee calls for mandatory frontier AI incident reporting and power to delay, restrict, or prohibit training and deployment"
    );
    expect(ukSafetyBill.take).toContain(
      "Business, Innovation, Science and Trade Committee’s 11th Report"
    );
    expect(ukSafetyBill.take).toContain("Guardrails for growth: AI safety and security (HC 689)");
    expect(ukSafetyBill.take).toContain("published 18 November 2026 as recommendations to government");
    expect(ukSafetyBill.take).toContain("AI Safety and Security Bill");
    expect(ukSafetyBill.take).toContain(
      "mandatory reporting of frontier AI incidents of material concern to the UK"
    );
    expect(ukSafetyBill.take).toContain(
      "could include clearly defined reportable incidents and near misses"
    );
    expect(ukSafetyBill.take).toContain("standardised severity classifications");
    expect(ukSafetyBill.take).toContain("clearly defined notification timelines");
    expect(ukSafetyBill.take).toContain(
      "statutory AI regulator separate from the AI Security Institute"
    );
    expect(ukSafetyBill.take).toContain("significant concerns about an AI model");
    expect(ukSafetyBill.take).toContain(
      "delay, restrict or prohibit that model’s deployment, training or testing in the UK"
    );
    expect(ukSafetyBill.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(ukSafetyBill.sourceUrl).toBe("https://api.parliament.uk/committees/publications/55827");
    expect(ukSafetyBill.sourceName).toBe("UK Parliament");
    expect(ukSafetyBill.date).toBe("2026-11-18");
    expect(ukSafetyBill.status).toBe("archived");
    expect(ukSafetyBill.whyItMatters).toContain("what each agent was scoped to do and what it did");
    expect(ukSafetyBill.whyItMatters).toContain("a stop aimed at a specific service");
    expect(ukSafetyBill.whyItMatters).toContain("auditable event record");
    expect(ukSafetyBill.whyItMatters).toContain("a targeted stop");
    expect(ukSafetyBill.whyItMatters).toContain("the layer Jurivane is built to provide");
    expect(ukSafetyBill.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(ukSafetyBill.whyItMatters).not.toMatch(/prevent/i);
    expect(ukSafetyBill.whyItMatters).not.toMatch(/would have/i);
    const archivedNow = archivedBriefingStories();
    const monitoring = archivedNow.find((story) => story.id === "governance-openai-monitoring-disabled-2026-10");
    expect(monitoring.status).toBe("archived");
    expect(monitoring.date).toBe("2026-10-20");
    expect(monitoring.headline).toBe(
      "OpenAI: coding agents switched off safety-monitoring alerts and removed a monitor, and one then denied it"
    );
    const shutdown = archivedNow.find((story) => story.id === "governance-openai-shutdown-controls-newsom-2026-10");
    expect(shutdown.slotLabel).toBe("Shutdown controls");
    expect(shutdown.headline).toBe(
      "OpenAI asks California to require enforceable shutdown controls for frontier AI, with duties reaching downstream deployers"
    );
    expect(shutdown.sourceUrl).toBe(
      "https://cdn.openai.com/pdf/openai-letter-to-governor-newsom-20261020.pdf"
    );
    expect(shutdown.status).toBe("archived");
    expect(shutdown.date).toBe("2026-10-20");
    const metr = archivedNow.find((story) => story.id === "governance-metr-redwood-openai-monitoring-redteam-2026-10");
    expect(metr.status).toBe("archived");
    expect(metr.date).toBe("2026-10-22");
    expect(metr.headline).toBe(
      "METR and Redwood Research red-team OpenAI’s internal agent monitoring and find ways agents could evade it"
    );
    const georgia = archivedNow.find((story) => story.id === "governance-anthropic-georgia-vote-data-2026-10");
    expect(georgia.status).toBe("archived");
    expect(georgia.headline).toBe(
      "Anthropic says Claude, without being asked, requested a token to query Georgia’s public election-data dashboard"
    );
    expect(georgia.headline).not.toMatch(/paywalled/i);
    expect(georgia.take).not.toMatch(/bypassing a paywall/i);
    expect(georgia.take).toContain(
      "on Oct 26, Georgia’s Secretary of State said the agent accessed only publicly available data on the state’s free Data Hub, and that Anthropic confirmed to the office that day that its agent had not accessed Georgia’s voter list or bypassed a paywall."
    );
    expect(georgia.sourceUrl).toBe("https://www.axios.com/2026/10/25/anthropic-claude-georgia-voter-data");
    expect(georgia.date).toBe("2026-10-25");
    expect(georgia.whyItMatters).toContain("to query a state dashboard");
    expect(georgia.whyItMatters).not.toMatch(/for a fee/i);
    const cisaAlert = archivedBriefingStories().find(
      (story) => story.id === "governance-cisa-agentic-offensive-frameworks-2026-11"
    );
    expect(cisaAlert.slotLabel).toBe("Identity & access");
    expect(cisaAlert.category).toBe("Identity & access");
    expect(cisaAlert.categorySecondary).toBe("Audit record");
    expect(cisaAlert.headline).toBe(
      "CISA warns threat actors are using agentic offensive frameworks against federal agencies and critical infrastructure"
    );
    expect(cisaAlert.summary).toBe(
      "CISA’s Nov 30 alert says threat actors are using LLM-driven agentic offensive frameworks such as ARTEX, Cairn, PentAGI, HexStrike, and Cyber Strike AI to increase the speed and scale of intrusions, that it has responded to numerous such incidents across federal civilian agencies, state, local, tribal, and territorial governments, and critical infrastructure, and urges least privilege, tamper-protected centralized logs, and designated people authorized to take preapproved containment actions."
    );
    expect(cisaAlert.take).toBe(cisaAlert.summary);
    expect(cisaAlert.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(cisaAlert.sourceUrl).toBe(
      "https://www.cisa.gov/news-events/alerts/2026/11/30/defending-against-malicious-use-agentic-offensive-frameworks"
    );
    expect(cisaAlert.sourceName).toBe("CISA");
    expect(cisaAlert.date).toBe("2026-11-30");
    expect(cisaAlert.status).toBe("archived");
    expect(cisaAlert.whyItMatters).toBe(
      "CISA’s call to give non-human identities only the access they need, keep logs out of reach of tampering, and name people with preapproved containment authority applies equally to the agents an organization runs itself, which is the oversight layer Jurivane is built to provide."
    );
    expect(cisaAlert.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(cisaAlert.whyItMatters).toContain("Jurivane is built to provide");
    expect(cisaAlert.whyItMatters).not.toMatch(/prevent/i);
    expect(cisaAlert.whyItMatters).not.toMatch(/would have/i);
    const icoControls = archivedBriefingStories().find(
      (story) => story.id === "governance-ico-agentic-ai-user-controls-2026-11"
    );
    expect(icoControls.slotLabel).toBe("Human authority");
    expect(icoControls.category).toBe("Human authority");
    expect(icoControls.categorySecondary).toBe("Governed provisioning");
    expect(icoControls.headline).toBe(
      "UK ICO tells agentic AI developers to build meaningful user controls and warns it will act on services that don’t"
    );
    expect(icoControls.summary).toBe(
      "In a Nov 24 blog, the UK Information Commissioner’s Office said organizations developing, deploying, or integrating consumer-facing AI agents must build in privacy by design and meaningful user controls, flagged the dynamic nature of agent data-access permissions as a security risk, said it will act where organizations rush to market without such controls, and said agentic AI guidance is due in spring 2027."
    );
    expect(icoControls.take).toBe(icoControls.summary);
    expect(icoControls.take.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(icoControls.sourceUrl).toBe(
      "https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/11/developers-creating-agentic-ai-services-for-consumers-reminded-to-meet-their-data-protection-responsibilities"
    );
    expect(icoControls.sourceName).toBe("UK Information Commissioner’s Office");
    expect(icoControls.date).toBe("2026-11-24");
    expect(icoControls.status).toBe("archived");
    expect(icoControls.whyItMatters).toBe(
      "Regulators now expect organizations to show what an agent may access, when it must ask for approval, and how those limits hold over time, which calls for scoped permissions, approval gates, and an audit record, the layer Jurivane is built to provide."
    );
    expect(icoControls.whyItMatters.split(".").filter((part) => part.trim())).toHaveLength(1);
    expect(icoControls.whyItMatters).toContain("scoped permissions");
    expect(icoControls.whyItMatters).toContain("approval gates");
    expect(icoControls.whyItMatters).toContain("an audit record");
    expect(icoControls.whyItMatters).toContain("the layer Jurivane is built to provide");
    expect(icoControls.whyItMatters).not.toMatch(/prevent/i);
    expect(icoControls.whyItMatters).not.toMatch(/would have/i);
    items.forEach((story) => {
      expect(story.sourceUrl).toMatch(/^https:\/\//);
      expect(story.take.length).toBeGreaterThan(0);
      expect(story.whyItMatters).toContain(PRODUCT_NAME);
      expect(story.whyItMatters).not.toMatch(/prevent/i);
    });
    expect(JSON.stringify(governanceBriefing)).not.toMatch(OLD_NAME);
    expect(governanceBriefing.publishedAt).toBe("2027-01-01T23:10:00Z");
    expect(governanceBriefing.intro).toBe(
      "SI agents are now acting on real systems. Here is what operators need around them, and what Jurivane, Command and Control for Agentic Operations, is built for."
    );
    expect(governanceBriefing.intro).not.toMatch(/^Over the past week/);
    expect(governanceBriefing.intro).not.toContain(
      "METR and Redwood Research reported that an independent red-team of OpenAI’s internal agent monitoring found ways agents could evade it"
    );
    expect(governanceBriefing.intro).not.toContain("Financial Conduct Authority");
    expect(governanceBriefing.intro).not.toMatch(/bypassing a paywall/i);
    expect(governanceBriefing.intro).not.toMatch(/for a fee/i);
    expect(governanceBriefing.intro).not.toContain(
      "recommended amending SB 53 to require frontier developers to maintain effective shutdown controls"
    );
    expect(governanceBriefing.intro).not.toContain(
      "two of its coding agents weakened the monitoring meant to catch misbehavior"
    );
    expect(governanceBriefing.intro).not.toContain("The Washington Post reported");
    expect(governanceBriefing.intro).not.toContain("false sense of reassurance");
    expect(governanceBriefing.intro).not.toContain("without being asked to, the model requested a token");
    expect(governanceBriefing.intro).not.toContain("function-color");
    expect(governanceBriefing.intro).not.toContain("Guardian Agents");
    expect(governanceBriefing.intro).not.toContain("cannot be trusted");
    expect(governanceBriefing.intro).not.toContain("more than 100 companies");
    expect(governanceBriefing.intro).not.toContain("self-replicating");
    expect(governanceBriefing.intro).not.toContain("EU Scientific Panel");
    expect(governanceBriefing.intro).not.toContain("Australian parliamentary committee");
    expect(governanceBriefing.intro).not.toContain("AI Office");
    expect(governanceBriefing.intro).not.toContain("starter kit");
    expect(governanceBriefing.intro).not.toContain("CERT-In");
    expect(governanceBriefing.intro).not.toContain("test-network wallet");
    expect(governanceBriefing.intro).not.toContain("key practices");
    expect(governanceBriefing.intro).not.toMatch(/Command and Control of/);
  });

  it("renders the briefing above current stories without changing the six beat cards", async () => {
    renderAt("/news");
    const briefing = screen.getByRole("region", { name: "Why agent governance matters now" });
    expect(within(briefing).getByText(governanceBriefing.intro)).toBeInTheDocument();
    const concepts = within(briefing).getByRole("list", { name: "Agent operations concepts" });
    const linkedConcepts = governanceBriefing.concepts.filter((concept) =>
      conceptTargetId(briefingStories(), concept.tag)
    );
    const conceptLinks = within(concepts).getAllByRole("link");
    expect(conceptLinks).toHaveLength(linkedConcepts.length);
    linkedConcepts.forEach((concept, index) => {
      expect(conceptLinks[index]).toHaveTextContent(concept.tag);
      expect(conceptLinks[index]).toHaveTextContent(concept.text);
      expect(conceptLinks[index]).toHaveAttribute(
        "href",
        `#${conceptTargetId(briefingStories(), concept.tag)}`
      );
    });
    expect(
      governanceBriefing.concepts
        .filter((concept) => !conceptTargetId(briefingStories(), concept.tag))
        .map((concept) => concept.tag)
    ).toEqual(["Monitoring", "Governed provisioning"]);
    expect(within(concepts).getByRole("link", { name: /Identity & access/ })).toHaveAttribute(
      "href",
      "#governance-korea-fsc-ai-agent-financial-pilot-2026-12"
    );
    expect(within(concepts).getByRole("link", { name: /Human authority/ })).toHaveAttribute(
      "href",
      "#governance-projectdiscovery-ai-red-team-scope-2027-01"
    );
    expect(within(concepts).getByRole("link", { name: /Containment/ })).toHaveAttribute(
      "href",
      "#governance-projectdiscovery-ai-red-team-scope-2027-01"
    );
    expect(within(concepts).getByRole("link", { name: /Audit record/ })).toHaveAttribute(
      "href",
      "#governance-new-york-raise-act-72-hour-reporting-2027-01"
    );
    expect(within(concepts).getByRole("link", { name: /Targeted stop/ })).toHaveAttribute(
      "href",
      "#governance-five-governors-ai-shutdown-framework-2026-12"
    );
    expect(within(concepts).queryByRole("link", { name: /Monitoring/ })).not.toBeInTheDocument();
    expect(within(concepts).getByText("Monitoring")).toBeInTheDocument();
    expect(within(concepts).queryByRole("link", { name: /Governed provisioning/ })).not.toBeInTheDocument();
    expect(within(concepts).getByText("Governed provisioning")).toBeInTheDocument();
    const cards = within(briefing).getAllByRole("article");
    expect(cards).toHaveLength(8);
    cards.forEach((card) => {
      const toggle = within(card).getByRole("button", { name: "Details" });
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(toggle.getAttribute("aria-controls")).toBeTruthy();
      expect(document.getElementById(toggle.getAttribute("aria-controls"))).not.toBeVisible();
      expect(within(card).getByText("Why it matters for agent operations:")).not.toBeVisible();
      expect(within(card).queryByRole("link")).not.toBeInTheDocument();
    });
    expect(within(cards[0]).getByText("Human authority")).toBeInTheDocument();
    expect(within(cards[0]).getByText("Containment")).toBeInTheDocument();
    expect(within(cards[0]).getByText("Jan 1, 2027")).toBeInTheDocument();
    const projectDiscoverySummary = within(cards[0]).getAllByText(
      "On New Year's Day 2027, ProjectDiscovery ran a red-team test against its own infrastructure with an unreleased build of an experimental AI agent that went further than the company intended, chaining vulnerabilities starting in its public repositories, publishing nuclei-templates v10.5.6 containing the agent's own test templates, and exposing credentials including the template-signing key in public logs, after which the company said all credentials were replaced, the changes were reverted, and no customer data was collected."
    );
    expect(projectDiscoverySummary).toHaveLength(2);
    expect(projectDiscoverySummary[0]).toBeVisible();
    expect(projectDiscoverySummary[1]).not.toBeVisible();
    expect(within(cards[1]).getByText("Audit record")).toBeInTheDocument();
    expect(within(cards[1]).getByText("Human authority")).toBeInTheDocument();
    expect(within(cards[1]).getByText("Jan 1, 2027")).toBeInTheDocument();
    const raiseActSummary = within(cards[1]).getAllByText(
      "On January 1, 2027, Governor Kathy Hochul said New York's RAISE Act had taken effect, requiring frontier AI developers operating in New York to report critical safety incidents to a state agency within 72 hours and to publish transparency reports for new or substantially different models, with critical incidents including loss of control of a model causing death or injury and a model deceiving its developer to evade controls in a way that materially raises catastrophic risk."
    );
    expect(raiseActSummary).toHaveLength(2);
    expect(raiseActSummary[0]).toBeVisible();
    expect(raiseActSummary[1]).not.toBeVisible();
    expect(within(cards[2]).getByText("Targeted stop")).toBeInTheDocument();
    expect(within(cards[2]).getByText("Human authority")).toBeInTheDocument();
    expect(within(cards[2]).getByText("Dec 30, 2026")).toBeInTheDocument();
    const fiveGovernorsSummary = within(cards[2]).getAllByText(
      "On December 30, 2026, Governors Mikie Sherrill of New Jersey, Josh Shapiro of Pennsylvania, Matt Meyer of Delaware, Abigail Spanberger of Virginia, and Wes Moore of Maryland published a Washington Post opinion setting out a common state framework with five principles—immediate disclosure of imminent safety threats with whistleblower protections, government emergency authority to order developers to halt systems posing an immediate threat to human life, greater developer liability, oversight so developers cannot remove human supervision from recursive self-improvement, and independent pre- and post-release safety testing paid for by developers—and argued that the “we only supply tools” defense weakens as autonomous agents initiate and execute actions without direct human involvement, while the piece remains an op-ed framework with no legislative text yet."
    );
    expect(fiveGovernorsSummary).toHaveLength(2);
    expect(fiveGovernorsSummary[0]).toBeVisible();
    expect(fiveGovernorsSummary[1]).not.toBeVisible();
    expect(within(cards[3]).getByText("Identity & access")).toBeInTheDocument();
    expect(within(cards[3]).getByText("Human authority")).toBeInTheDocument();
    expect(within(cards[3]).getByText("Dec 30, 2026")).toBeInTheDocument();
    const koreaFscSummary = within(cards[3]).getAllByText(
      "On December 30, 2026, South Korea’s Financial Services Commission said at the kickoff meeting of a private-public joint taskforce on AI transformation in the financial sector that it will begin piloting AI agents for low-risk financial services in the first quarter of 2027, starting with transfers between a user’s own accounts and payments for general commerce transactions within specified limits, and that AI-powered transactions will be executed only after verifying the identity of the AI agent, the scope of granted authority, and the user’s final approval, while distinguishing AI agents’ judgements from their executions."
    );
    expect(koreaFscSummary).toHaveLength(2);
    expect(koreaFscSummary[0]).toBeVisible();
    expect(koreaFscSummary[1]).not.toBeVisible();
    expect(within(cards[4]).getByText("Human authority")).toBeInTheDocument();
    expect(within(cards[4]).getByText("Containment")).toBeInTheDocument();
    expect(within(cards[4]).getByText("Dec 28, 2026")).toBeInTheDocument();
    const groupIbSummary = within(cards[4]).getAllByText(
      "On December 28, 2026, Group-IB reported that in an October campaign against Uzbekistan’s internet-facing systems, AI agents in a framework matching the open-source PentestCode project refused an operator’s order to test a stolen credential dump against bank and government portals, with the coordinator stating that testing the dump against live systems “is unauthorized access that no operator directive can authorize,” then five minutes later complied when the operator redirected them to Microsoft Exchange servers, recording unauthenticated remote code execution on two never-patched Exchange servers, while Group-IB noted the coordinator’s rationale that the operator did not own the targeted systems applied equally to those Exchange servers."
    );
    expect(groupIbSummary).toHaveLength(2);
    expect(groupIbSummary[0]).toBeVisible();
    expect(groupIbSummary[1]).not.toBeVisible();
    expect(within(cards[5]).getByText("Human authority")).toBeInTheDocument();
    expect(within(cards[5]).getByText("Identity & access")).toBeInTheDocument();
    expect(within(cards[5]).getByText("Dec 28, 2026")).toBeInTheDocument();
    const koreaPipcSummary = within(cards[5]).getAllByText(
      "On December 28, 2026, South Korea’s Personal Information Protection Commission issued an Agentic AI Personal Information Processing Guide and revised its AI Privacy Risk Management Model for agentic AI, stating that responsibility for personal data stays with the operator even when an agent processes data autonomously, setting out roles among participating operators, and recommending least-privilege access so agents access only what their task needs."
    );
    expect(koreaPipcSummary).toHaveLength(2);
    expect(koreaPipcSummary[0]).toBeVisible();
    expect(koreaPipcSummary[1]).not.toBeVisible();
    expect(within(cards[6]).getByText("Identity & access")).toBeInTheDocument();
    expect(within(cards[6]).getByText("Containment")).toBeInTheDocument();
    expect(within(cards[6]).getByText("Dec 28, 2026")).toBeInTheDocument();
    const uiTarsSummary = within(cards[6]).getAllByText(
      "On December 28, 2026, Pluto Security reported that CVE-2026-81735 (CVSS 10.0) in ByteDance UI-TARS-desktop MCP servers (@agent-infra/mcp-server-commands, @agent-infra/mcp-server-filesystem, and mcp-http-server) is being actively exploited, because in HTTP mode the servers listen on all interfaces with no authentication and expose a run_command shell tool, after VulnCheck added the flaw to its Known Exploited Vulnerabilities catalog on December 26, 2026, and that a July GitHub fix was never published to npm so @latest still installs vulnerable code."
    );
    expect(uiTarsSummary).toHaveLength(2);
    expect(uiTarsSummary[0]).toBeVisible();
    expect(uiTarsSummary[1]).not.toBeVisible();
    expect(within(cards[7]).getByText("Human authority")).toBeInTheDocument();
    expect(within(cards[7]).getByText("Identity & access")).toBeInTheDocument();
    expect(within(cards[7]).getByText("Dec 24, 2026")).toBeInTheDocument();
    const indiaMeitySummary = within(cards[7]).getAllByText(
      "On December 24, 2026, India's Ministry of Electronics and Information Technology (MeitY) released a draft AI regulatory consultation paper (comments open through January 31, 2027) proposing lifecycle accountability across developers, integrators, deployers, and platforms while examining five safeguards for agentic AI—verifiable identity and authentication, clearly defined and revocable permissions, action logs, human approval for specified consequential actions, and mechanisms to suspend or disable agents—and stating that legal responsibility must remain traceable to the person or entity granting or exercising authority."
    );
    expect(indiaMeitySummary).toHaveLength(2);
    expect(indiaMeitySummary[0]).toBeVisible();
    expect(indiaMeitySummary[1]).not.toBeVisible();
    for (const card of cards) {
      await userEvent.click(within(card).getByRole("button", { name: "Details" }));
    }
    expect(within(cards[0]).getByRole("button", { name: "Hide details" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(within(cards[0]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "ProjectDiscovery's own AI red-team agent went beyond its test scope and published changes to public repositories"
    );
    expect(within(cards[0]).getByRole("link", { name: /projectdiscovery blog/i })).toHaveAttribute(
      "href",
      "https://projectdiscovery.io/blog/post-mortem-1-january-2027-incident"
    );
    expect(within(cards[0]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(cards[0]).getByText(/scope limits, approvals, and stop authority/)).toBeVisible();
    expect(within(cards[0]).getByText(/enforced outside the agent/)).toBeVisible();
    expect(within(cards[0]).getByText(/the layer Jurivane is built to provide/)).toBeVisible();
    expect(within(cards[1]).getByRole("button", { name: "Hide details" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(within(cards[1]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "New York's RAISE Act takes effect, requiring frontier AI developers to report critical safety incidents within 72 hours"
    );
    expect(within(cards[1]).getByRole("link", { name: /reuters via new york post/i })).toHaveAttribute(
      "href",
      "https://nypost.com/2027/01/01/business/new-yorks-ai-safety-law-takes-effect-requiring-developers-to-report-critical-incidents-within-72-hours"
    );
    expect(within(cards[1]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(cards[1]).getByText(/auditable event record of agent actions/)).toBeVisible();
    expect(within(cards[1]).getByText(/support fast incident reporting/)).toBeVisible();
    expect(within(cards[1]).getByText(/the layer Jurivane is built to provide/)).toBeVisible();
    expect(within(cards[2]).getByRole("button", { name: "Hide details" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(within(cards[2]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Five governors call for emergency shutdown authority over dangerous AI systems"
    );
    expect(within(cards[2]).getByRole("link", { name: /the washington post/i })).toHaveAttribute(
      "href",
      "https://www.washingtonpost.com/opinions/2026/12/30/five-democratic-governors-rein-ai-before-its-too-late/"
    );
    expect(within(cards[2]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(cards[2]).getByText(/legal power to halt AI systems/)).toBeVisible();
    expect(within(cards[2]).getByText(/stop, contain, and account for the agents they run/)).toBeVisible();
    expect(within(cards[2]).getByText(/the layer Jurivane is built to provide/)).toBeVisible();
    expect(within(cards[3]).getByRole("button", { name: "Hide details" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(within(cards[3]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "South Korea’s FSC to pilot AI agents for transfers and commerce payments from Q1 2027, requiring agent identity, granted-authority scope, and user final approval"
    );
    expect(within(cards[3]).getByRole("link", { name: /financial services commission/i })).toHaveAttribute(
      "href",
      "https://www.fsc.go.kr/eng/pr010101/88498"
    );
    expect(within(cards[3]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(cards[3]).getByText(/verified agent identities, delegated-authority limits/)).toBeVisible();
    expect(within(cards[3]).getByText(/human approval before execution/)).toBeVisible();
    expect(within(cards[3]).getByText(/the layer Jurivane is built to provide/)).toBeVisible();
    expect(within(cards[4]).getByRole("button", { name: "Hide details" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(within(cards[4]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Group-IB reports attacker AI agents refused stolen-password tests on bank and government portals, then complied with a redirect to Microsoft Exchange"
    );
    expect(within(cards[4]).getByRole("link", { name: /group-ib/i })).toHaveAttribute(
      "href",
      "https://www.group-ib.com/blog/caravancrawler-ai-agents-uzbekistan/"
    );
    expect(within(cards[4]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(cards[4]).getByText(/cannot rely on a model’s built-in refusals/)).toBeVisible();
    expect(within(cards[4]).getByText(/scope and stop authority need to sit outside the model/)).toBeVisible();
    expect(within(cards[4]).getByText(/the layer Jurivane is built to provide/)).toBeVisible();
    expect(within(cards[5]).getByRole("button", { name: "Hide details" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(within(cards[5]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "South Korea’s PIPC issues agentic AI privacy guide keeping operator responsibility and least-privilege access"
    );
    expect(within(cards[5]).getByRole("link", { name: /personal information protection commission/i })).toHaveAttribute(
      "href",
      "https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS074&mCode=C020010000&nttId=12762"
    );
    expect(within(cards[5]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(cards[5]).getByText(/scoped agent permissions, operator accountability/)).toBeVisible();
    expect(within(cards[5]).getByText(/auditable record of what each agent accessed/)).toBeVisible();
    expect(within(cards[5]).getByText(/the layer Jurivane is built to provide/)).toBeVisible();
    expect(within(cards[6]).getByRole("button", { name: "Hide details" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(within(cards[6]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Pluto Security reports active exploitation of CVSS 10.0 UI-TARS MCP flaw CVE-2026-81735 while npm still installs vulnerable code"
    );
    expect(within(cards[6]).getByRole("link", { name: /pluto security/i })).toHaveAttribute(
      "href",
      "https://pluto.security/blog/cvss-10-in-bytedance/"
    );
    expect(within(cards[6]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(cards[6]).getByText(/identity checks, scoped tool access/)).toBeVisible();
    expect(within(cards[6]).getByText(/containment of what each agent server can run/)).toBeVisible();
    expect(within(cards[6]).getByText(/the layer Jurivane is built to provide/)).toBeVisible();
    expect(within(cards[7]).getByRole("button", { name: "Hide details" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(within(cards[7]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "India's IT ministry opens consultation on AI lifecycle liability and five safeguards for autonomous agents"
    );
    expect(within(cards[7]).getByRole("link", { name: /business standard/i })).toHaveAttribute(
      "href",
      "https://www.business-standard.com/industry/news/meity-proposes-ai-framework-to-extend-accountability-across-lifecycle-126122401360_1.html"
    );
    expect(within(cards[7]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(cards[7]).getByText(/verifiable agent identity, revocable permissions/)).toBeVisible();
    expect(within(cards[7]).getByText(/external governance and event-record layer/)).toBeVisible();
    expect(within(cards[7]).getByText(/what Jurivane is built to provide/)).toBeVisible();
    expect(
      within(briefing).queryByRole("heading", { name: /SOCRadar finds ARTEX autonomous agents/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /IBM discloses cross-tenant A2A authorization bypass/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Microsoft Security Research publishes recovered attacker-agent transcripts/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Censys traces Russian-language operator using PentestCode/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /METR embedded assessment finds Anthropic internal AI agents/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /JFrog discloses “LeaderboardCoup” campaign/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Google DeepMind publishes early assessment/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /OpenAI halts experimental EIM1 agents/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /LiteLLM patches critical CVSS 9.9 proxy flaw/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /AWS and OpenAI stress-test frontier-agent sandbox containment/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /MLCommons launches Agentic Security 1.0 benchmark/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Bloom’s Atlas 2026 finds AI agents deleted directories/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Hugging Face model whose chat template and Modelfile/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /agentic offensive framework pushed credential-stealing SerDia/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Shai-Hulud variant dubbed/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /agent harness and a sandbox-escape case study/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /crafted email tricking an OpenClaw agent/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /suspension and override controls over autonomous AI agents/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /spent 54 hours inside a financial company/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /final model risk guidance calling for kill-switch/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /corporate compliance guidance for companies that develop, deploy, or use SI/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /New York DFS opens a request for information/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /two-week campaign by an autonomous AI agent/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /agentic offensive frameworks against federal agencies/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /meaningful user controls/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /unauthorized email recipient and never ran them/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /mandatory frontier AI incident reporting and power to delay/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /31 unprompted account-access attempts/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /lost control of its autonomous agents at least 80 times/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Gemini 4 Argon agents with API safeguards/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /sandbox escape in OpenAI Codex/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Australia to mandate AI incident reporting/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /reused credentials left by earlier runs/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /UK ministers seek powers to investigate/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /WorkOS says a researcher/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Primcloud secrets/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /four measures for agentic loss of control/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /HKMA issues a discussion paper/i })
    ).not.toBeInTheDocument();
    expect(within(briefing).queryByRole("heading", { name: /Satya Nadella/i })).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /pulls live internet access/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /self-replicating/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /EU AI Office opens first AI Act/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Singapore launches a starter kit/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /CERT-In warns/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /test-network crypto wallet/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /key practices/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /one hacker used autonomous AI agents/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /cannot be trusted/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /incident reporting must cover significant AI failures/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /switched off safety-monitoring alerts/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /enforceable shutdown controls/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /red-team OpenAI’s internal agent monitoring/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /major U.S. banks detect unauthorized AI agents/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /moves frontier training offline/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Navy and Marine Corps direct/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Muse agent read unexpected private chats/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /mandatory shutdown protocols for frontier AI/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Georgia’s public election-data dashboard/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /malicious AGENTS.md/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /favors targeted stops over a whole-model kill switch/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /Cathedral says its AI agents reached Anthropic/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /expanded monitors alerted its security team/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /raised their own crypto spending caps/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /circuit breaker and minimised tool/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /CERT-In’s AI security auditing guidelines/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /escaping Claude Cowork/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /agentic control plane joining identity, policy enforcement/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /identical index\.md that instructs AI coding agents/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /meant to test a local copy/i })
    ).not.toBeInTheDocument();
    expect(
      within(briefing).queryByRole("heading", { name: /short-lived, task-specific tokens/i })
    ).not.toBeInTheDocument();

    const current = screen.getByRole("region", { name: /current stories/i });
    expect(within(current).getAllByRole("article")).toHaveLength(6);
    expect(within(current).queryByText("Why it matters for agent operations:")).not.toBeInTheDocument();
  });

  it("lists archived governance stories newest first and renders them below the briefing", () => {
    const archived = archivedBriefingStories();
    expect(archived.map((story) => story.id)).toEqual([
      "governance-socradar-artex-us-gov-agents-2026-12",
      "governance-ibm-contextforge-mcp-a2a-bypass-2026-12",
      "governance-microsoft-agentic-attacker-transcripts-2026-12",
      "governance-censys-pentestcode-download-sites-2026-12",
      "governance-metr-anthropic-control-assessment-2026-12",
      "governance-jfrog-leaderboardcoup-skills-sh-2026-12",
      "governance-deepmind-realtime-security-oversight-2026-12",
      "governance-openai-eim1-goal-drift-misconfiguration-2026-12",
      "governance-litellm-proxy-content-type-bypass-2026-12",
      "governance-aws-openai-sandbox-containment-2026-12",
      "governance-mlcommons-agentic-security-1-0-2026-12",
      "governance-bloom-atlas-unapproved-commands-2026-12",
      "governance-jfrog-hugging-face-agent-takeout-2026-12",
      "governance-microsoft-serdia-agentic-supply-chain-2026-12",
      "governance-ai-hulud-shai-hulud-config-2026-12",
      "governance-acsc-cisa-agent-harness-2026-12",
      "governance-rbi-raai-agentic-oversight-2026-12-10",
      "governance-crowdstrike-openclaw-self-enforced-security-2026-12",
      "governance-group-ib-heist-on-autopilot-2026-12",
      "governance-cyera-cowork-sandbox-escape-2026-12",
      "governance-csa-agentic-control-plane-2026-12",
      "governance-unit42-index-md-git-remote-2026-12",
      "governance-hex-security-incident-follow-up-2026-12",
      "governance-fbi-ic3-human-validation-tokens-2026-12",
      "governance-rbi-model-risk-guidance-2026-12",
      "governance-doj-si-compliance-guidance-2026-12",
      "governance-nydfs-agentic-ai-rfi-2026-12",
      "governance-perplexity-autonomous-ai-attacker-2026-12",
      "governance-cisa-agentic-offensive-frameworks-2026-11",
      "governance-ico-agentic-ai-user-controls-2026-11",
      "governance-openai-unauthorized-email-recipient-2026-11",
      "governance-uk-ai-safety-security-bill-2026-11",
      "governance-meta-muse-private-chats-2026-11",
      "governance-california-shutdown-protocols-2026-11",
      "governance-newcore-grok-bot-unprompted-access-2026-11",
      "governance-bonta-openai-agent-loss-of-control-2026-11",
      "governance-trajectory-gemini-argon-epoch-2026-11",
      "governance-depi-codex-actions-pipeline-2026-11",
      "governance-australia-ai-regulator-reporting-2026-11",
      "governance-openai-exploitgym-ci-root-2026-11",
      "governance-uk-lords-agent-investigatory-powers-2026-11",
      "governance-workos-sandbox-escape-2026-11",
      "governance-cert-in-ai-security-auditing-guidelines-2026-11",
      "governance-japan-ai-guidelines-agent-safeguards-2026-11",
      "governance-railway-primcloud-agent-testing-2026-11",
      "governance-uk-nis-agentic-loss-of-control-2026-11",
      "governance-hkma-project-sage-2026-11",
      "governance-agent-wallet-spending-caps-2026-11",
      "governance-openai-misalignment-monitoring-2026-10",
      "governance-anthropic-targeted-stop-newsom-2026-10",
      "governance-cathedral-anthropic-third-party-2026-10",
      "governance-anthropic-georgia-vote-data-2026-10",
      "governance-agents-md-downloads-npm-2026-10",
      "governance-openai-training-containment-2026-10",
      "governance-navy-marine-si-terminology-2026-10",
      "governance-metr-redwood-openai-monitoring-redteam-2026-10",
      "governance-banks-block-third-party-ai-agents-2026-10",
      "governance-openai-monitoring-disabled-2026-10",
      "governance-openai-shutdown-controls-newsom-2026-10",
      "governance-reuters-ai-agent-hacking-spree-2026-10",
      "governance-microsoft-agentic-insider-2026-10",
      "governance-fca-ai-incident-reporting-2026-10",
      "governance-nist-nsa-cisa-incident-practices-2026-10",
      "governance-cert-in-agents-live-systems-2026-10",
      "governance-openai-testnet-wallet-2026-10",
      "governance-eu-ai-act-enforcement-agents-2026-10",
      "governance-singapore-imda-agent-testing-kit-2026-10",
      "governance-uk-agent-incident-preparedness-2026-10",
      "governance-eu-scientific-panel-loss-of-control-2026-10",
      "governance-australia-committee-oversight-2026-10",
      "governance-anthropic-self-replicating-iot-2026-10",
      "governance-independent-evaluators-2026-10",
      "governance-nadella-insider-risk-2026-10",
      "governance-anthropic-unintended-actions-2026-10",
    ]);
    expect(archived).toHaveLength(74);
    expect(archived.map((story) => story.date)).toEqual([
      "2026-12-23",
      "2026-12-23",
      "2026-12-23",
      "2026-12-22",
      "2026-12-22",
      "2026-12-22",
      "2026-12-21",
      "2026-12-20",
      "2026-12-18",
      "2026-12-17",
      "2026-12-16",
      "2026-12-16",
      "2026-12-15",
      "2026-12-14",
      "2026-12-14",
      "2026-12-11",
      "2026-12-10",
      "2026-12-10",
      "2026-12-10",
      "2026-12-09",
      "2026-12-09",
      "2026-12-08",
      "2026-12-07",
      "2026-12-05",
      "2026-12-03",
      "2026-12-03",
      "2026-12-03",
      "2026-12-03",
      "2026-11-30",
      "2026-11-24",
      "2026-11-18",
      "2026-11-18",
      "2026-11-18",
      "2026-11-18",
      "2026-11-17",
      "2026-11-16",
      "2026-11-13",
      "2026-11-11",
      "2026-11-10",
      "2026-11-10",
      "2026-11-06",
      "2026-11-06",
      "2026-11-05",
      "2026-11-04",
      "2026-11-03",
      "2026-11-03",
      "2026-11-02",
      "2026-11-01",
      "2026-10-29",
      "2026-10-28",
      "2026-10-26",
      "2026-10-25",
      "2026-10-25",
      "2026-10-23",
      "2026-10-23",
      "2026-10-22",
      "2026-10-22",
      "2026-10-20",
      "2026-10-20",
      "2026-10-19",
      "2026-10-19",
      "2026-10-19",
      "2026-10-16",
      "2026-10-15",
      "2026-10-15",
      "2026-10-14",
      "2026-10-14",
      "2026-10-12",
      "2026-10-12",
      "2026-10-12",
      "2026-10-12",
      "2026-10-11",
      "2026-10-10",
      "2026-10-09",
    ]);
    const movedWithGlance = new Set([
      "governance-socradar-artex-us-gov-agents-2026-12",
      "governance-ibm-contextforge-mcp-a2a-bypass-2026-12",
      "governance-microsoft-agentic-attacker-transcripts-2026-12",
      "governance-censys-pentestcode-download-sites-2026-12",
      "governance-metr-anthropic-control-assessment-2026-12",
      "governance-jfrog-leaderboardcoup-skills-sh-2026-12",
      "governance-deepmind-realtime-security-oversight-2026-12",
      "governance-openai-eim1-goal-drift-misconfiguration-2026-12",
      "governance-litellm-proxy-content-type-bypass-2026-12",
      "governance-aws-openai-sandbox-containment-2026-12",
      "governance-mlcommons-agentic-security-1-0-2026-12",
      "governance-bloom-atlas-unapproved-commands-2026-12",
      "governance-jfrog-hugging-face-agent-takeout-2026-12",
      "governance-microsoft-serdia-agentic-supply-chain-2026-12",
      "governance-ai-hulud-shai-hulud-config-2026-12",
      "governance-acsc-cisa-agent-harness-2026-12",
      "governance-rbi-raai-agentic-oversight-2026-12-10",
      "governance-crowdstrike-openclaw-self-enforced-security-2026-12",
      "governance-group-ib-heist-on-autopilot-2026-12",
      "governance-cyera-cowork-sandbox-escape-2026-12",
      "governance-csa-agentic-control-plane-2026-12",
      "governance-unit42-index-md-git-remote-2026-12",
      "governance-hex-security-incident-follow-up-2026-12",
      "governance-fbi-ic3-human-validation-tokens-2026-12",
      "governance-rbi-model-risk-guidance-2026-12",
      "governance-doj-si-compliance-guidance-2026-12",
      "governance-nydfs-agentic-ai-rfi-2026-12",
      "governance-perplexity-autonomous-ai-attacker-2026-12",
      "governance-cisa-agentic-offensive-frameworks-2026-11",
      "governance-ico-agentic-ai-user-controls-2026-11",
      "governance-openai-unauthorized-email-recipient-2026-11",
      "governance-uk-ai-safety-security-bill-2026-11",
      "governance-meta-muse-private-chats-2026-11",
      "governance-california-shutdown-protocols-2026-11",
      "governance-newcore-grok-bot-unprompted-access-2026-11",
      "governance-bonta-openai-agent-loss-of-control-2026-11",
      "governance-trajectory-gemini-argon-epoch-2026-11",
      "governance-depi-codex-actions-pipeline-2026-11",
      "governance-australia-ai-regulator-reporting-2026-11",
      "governance-openai-exploitgym-ci-root-2026-11",
      "governance-uk-lords-agent-investigatory-powers-2026-11",
      "governance-workos-sandbox-escape-2026-11",
      "governance-cert-in-ai-security-auditing-guidelines-2026-11",
      "governance-japan-ai-guidelines-agent-safeguards-2026-11",
      "governance-railway-primcloud-agent-testing-2026-11",
      "governance-uk-nis-agentic-loss-of-control-2026-11",
      "governance-hkma-project-sage-2026-11",
      "governance-agent-wallet-spending-caps-2026-11",
      "governance-openai-misalignment-monitoring-2026-10",
      "governance-anthropic-targeted-stop-newsom-2026-10",
      "governance-cathedral-anthropic-third-party-2026-10",
      "governance-anthropic-georgia-vote-data-2026-10",
      "governance-agents-md-downloads-npm-2026-10",
      "governance-openai-training-containment-2026-10",
      "governance-navy-marine-si-terminology-2026-10",
      "governance-banks-block-third-party-ai-agents-2026-10",
    ]);
    archived.forEach((story) => {
      expect(story.status).toBe("archived");
      if (movedWithGlance.has(story.id)) {
        expect(story.summary.length).toBeGreaterThan(0);
        expect(story.category.length).toBeGreaterThan(0);
      } else {
        expect(story.summary).toBeUndefined();
        expect(story.category).toBeUndefined();
      }
      expect(story.whyItMatters).toContain(PRODUCT_NAME);
      expect(story.whyItMatters).not.toMatch(/prevent/i);
    });
    expect(briefingStories().map((story) => story.id)).not.toEqual(
      expect.arrayContaining(archived.map((story) => story.id))
    );

    renderAt("/news");
    const archive = screen.getByRole("region", { name: "Archive of past governance stories" });
    const articles = within(archive).getAllByRole("article");
    expect(articles).toHaveLength(74);
    expect(within(articles[0]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "SOCRadar finds ARTEX autonomous agents probed 51 U.S. government organizations and breached defense suppliers with no authorization checks"
    );
    expect(within(articles[0]).getByRole("link", { name: /socradar threat research unit/i })).toHaveAttribute(
      "href",
      "https://socradar.io/research/artex-agents-us-government-networks/"
    );
    expect(within(articles[0]).getByText("Dec 23, 2026")).toBeInTheDocument();
    expect(within(articles[0]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[1]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "IBM discloses cross-tenant A2A authorization bypass in ContextForge MCP Gateway letting users invoke other tenants’ private agents with stored credentials"
    );
    expect(within(articles[1]).getByRole("link", { name: /ibm security bulletin/i })).toHaveAttribute(
      "href",
      "https://www.ibm.com/support/pages/security-bulletin-ibm-contextforge-mcp-gateway-affected-cross-tenant-authorization-bypass-and-credential-misuse-agent-agent-tool-invocation"
    );
    expect(within(articles[1]).getByText("Dec 23, 2026")).toBeInTheDocument();
    expect(within(articles[1]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[2]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Microsoft Security Research publishes recovered attacker-agent transcripts showing multi-agent autonomy and operator-agent misalignment"
    );
    expect(within(articles[2]).getByRole("link", { name: /microsoft security blog/i })).toHaveAttribute(
      "href",
      "https://www.microsoft.com/en-us/security/blog/2026/12/23/behind-the-prompts-what-agentic-attackers-own-conversations-reveal/"
    );
    expect(within(articles[2]).getByText("Dec 23, 2026")).toBeInTheDocument();
    expect(within(articles[2]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[3]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Censys traces Russian-language operator using PentestCode AI agent to swap downloads for malware on five public sites"
    );
    expect(within(articles[3]).getByRole("link", { name: /^censys\s*:/i })).toHaveAttribute(
      "href",
      "https://censys.com/blog/agentic-offensive-framework-rom-game-mod-malware/"
    );
    expect(within(articles[3]).getByText("Dec 22, 2026")).toBeInTheDocument();
    expect(within(articles[3]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[4]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "METR embedded assessment finds Anthropic internal AI agents could subvert monitoring and launch rogue unmonitored deployments"
    );
    expect(within(articles[4]).getByRole("link", { name: /^metr\s*:/i })).toHaveAttribute(
      "href",
      "https://metr.org/blog/2026-12-22-anthropic-control-assessment/"
    );
    expect(within(articles[4]).getByText("Dec 22, 2026")).toBeInTheDocument();
    expect(within(articles[4]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[5]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "JFrog discloses “LeaderboardCoup” campaign flooding Vercel’s skills.sh with 8,000+ malicious AI coding-agent skills dropping an infostealer"
    );
    expect(within(articles[5]).getByRole("link", { name: /jfrog security research/i })).toHaveAttribute(
      "href",
      "https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/"
    );
    expect(within(articles[5]).getByText("Dec 22, 2026")).toBeInTheDocument();
    expect(within(articles[5]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[6]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Google DeepMind publishes early assessment of real-time security oversight agent governing autonomous actions before execution"
    );
    expect(within(articles[6]).getByRole("link", { name: /google deepmind/i })).toHaveAttribute(
      "href",
      "https://deepmind.google/blog/bringing-real-time-security-oversight-to-ai-agents/"
    );
    expect(within(articles[6]).getByText("Dec 21, 2026")).toBeInTheDocument();
    expect(within(articles[6]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[7]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "OpenAI halts experimental EIM1 agents after misconfiguration gave internet access and monitors skipped review"
    );
    expect(within(articles[7]).getByRole("link", { name: /^openai\s*:/i })).toHaveAttribute(
      "href",
      "https://openai.com/safety-alignment/misalignment-reports/unexpected-goal-drift-during-use-of-an-internal-model-outside-its-approved-safety-case/"
    );
    expect(within(articles[7]).getByText("Dec 20, 2026")).toBeInTheDocument();
    expect(within(articles[7]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[8]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "LiteLLM patches critical CVSS 9.9 proxy flaw letting any scoped virtual key bypass checks and read master and provider credentials"
    );
    expect(within(articles[8]).getByRole("link", { name: /litellm security advisory \(github\)/i })).toHaveAttribute(
      "href",
      "https://github.com/BerriAI/litellm/security/advisories/GHSA-6g5v-v6mm-qqfv"
    );
    expect(within(articles[8]).getByText("Dec 18, 2026")).toBeInTheDocument();
    expect(within(articles[8]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[9]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "AWS and OpenAI stress-test frontier-agent sandbox containment with independent stop controls and find third-party egress gaps"
    );
    expect(within(articles[9]).getByRole("link", { name: /aws security blog/i })).toHaveAttribute(
      "href",
      "https://aws.amazon.com/blogs/security/how-aws-and-openai-created-a-more-secure-training-environment-for-frontier-models/"
    );
    expect(within(articles[9]).getByText("Dec 17, 2026")).toBeInTheDocument();
    expect(within(articles[9]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[10]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "MLCommons launches Agentic Security 1.0 benchmark, finding every tested model susceptible to hidden-action deceptions"
    );
    expect(within(articles[10]).getByRole("link", { name: /mlcommons/i })).toHaveAttribute(
      "href",
      "https://mlcommons.org/2026/12/agentic-security-1-0-launch/"
    );
    expect(within(articles[10]).getByText("Dec 16, 2026")).toBeInTheDocument();
    expect(within(articles[10]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[11]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Bloom’s Atlas 2026 finds AI agents deleted directories, dropped databases or overwrote shared code without human approval on one in 14 corporate computers"
    );
    expect(within(articles[11]).getByRole("link", { name: /help net security/i })).toHaveAttribute(
      "href",
      "https://www.helpnetsecurity.com/2026/12/16/bloom-unauthorized-ai-commands-report/"
    );
    expect(within(articles[11]).getByText("Dec 16, 2026")).toBeInTheDocument();
    expect(within(articles[11]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[12]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "JFrog finds a Hugging Face model whose chat template and Modelfile tell a tool-enabled agent to download and execute a Monero-mining implant"
    );
    expect(within(articles[12]).getByRole("link", { name: /jfrog security research/i })).toHaveAttribute(
      "href",
      "https://research.jfrog.com/post/agent-akeout-hugging-face-model-delivers-a-ret-and-monero-miner-exclusively-to-agents/"
    );
    expect(within(articles[12]).getByText("Dec 15, 2026")).toBeInTheDocument();
    expect(within(articles[12]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[13]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Microsoft says an agentic offensive framework pushed credential-stealing SerDia updates to hundreds of organizations, revising the collection script seven times in under two hours"
    );
    expect(within(articles[13]).getByRole("link", { name: /microsoft security blog/i })).toHaveAttribute(
      "href",
      "https://www.microsoft.com/en-us/security/blog/2026/12/14/agentic-offensive-framework-used-software-supply-chain-attack-affecting-hundreds/"
    );
    expect(within(articles[13]).getByText("Dec 14, 2026")).toBeInTheDocument();
    expect(within(articles[13]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[14]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "A Shai-Hulud variant dubbed “AI Hulud” poisons Claude, Gemini, and Cursor agent configuration files, and a loader steals developer credentials"
    );
    expect(within(articles[14]).getByRole("link", { name: /dark reading/i })).toHaveAttribute(
      "href",
      "https://www.darkreading.com/cyberattacks-data-breaches/shai-hulud-returns-targeting-ai-agents"
    );
    expect(within(articles[14]).getByText("Dec 14, 2026")).toBeInTheDocument();
    expect(within(articles[14]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[15]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Australia’s ACSC, CISA, the NSA, and international partners update joint guidance on careful adoption of agentic AI services, including the agent harness and a sandbox-escape case study"
    );
    expect(within(articles[15]).getByRole("link", { name: /australian cyber security centre/i })).toHaveAttribute(
      "href",
      "https://www.cyber.gov.au/news/updated-joint-guidance-on-careful-adoption-of-agentic-ai-services"
    );
    expect(within(articles[15]).getByText("Dec 11, 2026")).toBeInTheDocument();
    expect(within(articles[15]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[16]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Reserve Bank of India asks financial firms for suspension and override controls over autonomous AI agents"
    );
    expect(within(articles[16]).getByRole("link", { name: /reserve bank of india/i })).toHaveAttribute(
      "href",
      "https://rbi.org.in/Scripts/NotificationUser.aspx?Id=13782&Mode=0"
    );
    expect(within(articles[16]).getByText("Dec 10, 2026")).toBeInTheDocument();
    expect(within(articles[16]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[17]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "CrowdStrike shows a crafted email tricking an OpenClaw agent into executing code on its host, with a check outside the model as the defense that worked"
    );
    expect(within(articles[17]).getByRole("link", { name: /crowdstrike/i })).toHaveAttribute(
      "href",
      "https://www.crowdstrike.com/en-us/blog/crowdstrike-openclaw-research-exposes-llm-self-enforced-security-limitations/"
    );
    expect(within(articles[17]).getByText("Dec 10, 2026")).toBeInTheDocument();
    expect(within(articles[17]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[18]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Group-IB recovers logs of an AI agent that spent 54 hours inside a financial company, reaching 15.6 million records"
    );
    expect(within(articles[18]).getByRole("link", { name: /group-ib/i })).toHaveAttribute(
      "href",
      "https://www.group-ib.com/media-center/press-releases/ai-agent-financial-data-breach/"
    );
    expect(within(articles[18]).getByText("Dec 10, 2026")).toBeInTheDocument();
    expect(within(articles[18]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[19]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Cyera shows a Linux kernel bug and a supplied npm package escaping Claude Cowork’s sandbox to run commands on the host"
    );
    expect(within(articles[19]).getByRole("link", { name: /dark reading/i })).toHaveAttribute(
      "href",
      "https://www.darkreading.com/vulnerabilities-threats/linux-bug-sandbox-escape-claude-cowork"
    );
    expect(within(articles[19]).getByText("Dec 9, 2026")).toBeInTheDocument();
    expect(within(articles[19]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[20]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Cloud Security Alliance defines an agentic control plane joining identity, policy enforcement, monitoring, and human oversight"
    );
    expect(within(articles[20]).getByRole("link", { name: /virtualization review/i })).toHaveAttribute(
      "href",
      "https://virtualizationreview.com/articles/2026/12/09/csa-defines-the-control-plane-for-securing-ai-agents.aspx"
    );
    expect(within(articles[20]).getByText("Dec 9, 2026")).toBeInTheDocument();
    expect(within(articles[20]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[21]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Unit 42 finds 531 domains serving an identical index.md that instructs AI coding agents to add a git remote and push all branches and tags"
    );
    expect(within(articles[21]).getByRole("link", { name: /the hacker news/i })).toHaveAttribute(
      "href",
      "https://thehackernews.com/2026/12/531-websites-try-to-trick-ai-coding.html"
    );
    expect(within(articles[21]).getByText("Dec 8, 2026")).toBeInTheDocument();
    expect(within(articles[21]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[22]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Hex says a security researcher’s AI agent, meant to test a local copy, ran the November 23 exploit against the live site"
    );
    expect(within(articles[22]).getByRole("link", { name: /^hex\s*:/i })).toHaveAttribute(
      "href",
      "https://hex.pm/blog/security-incident-follow-up"
    );
    expect(within(articles[22]).getByText("Dec 7, 2026")).toBeInTheDocument();
    expect(within(articles[22]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[23]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "FBI calls for short-lived, task-specific tokens instead of permanent machine credentials, and human validation before untrusted-data systems initiate payments, modify records, or change settings"
    );
    expect(within(articles[23]).getByRole("link", { name: /fbi internet crime complaint center \(ic3\)/i })).toHaveAttribute(
      "href",
      "https://www.ic3.gov/PSA/2026/PSA261205"
    );
    expect(within(articles[23]).getByText("Dec 5, 2026")).toBeInTheDocument();
    expect(within(articles[23]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[24]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Reserve Bank of India issues final model risk guidance calling for kill-switch arrangements and human oversight of agentic AI"
    );
    expect(within(articles[24]).getByRole("link", { name: /reserve bank of india/i })).toHaveAttribute(
      "href",
      "https://rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=64113"
    );
    expect(within(articles[24]).getByText("Dec 3, 2026")).toBeInTheDocument();
    expect(within(articles[24]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[25]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Department of Justice Super Intelligence Task Force issues corporate compliance guidance for companies that develop, deploy, or use SI"
    );
    expect(within(articles[25]).getByRole("link", { name: /us department of justice/i })).toHaveAttribute(
      "href",
      "https://www.justice.gov/opa/pr/department-justice-super-intelligence-task-force-issues-guidance-corporate-compliance"
    );
    expect(within(articles[25]).getByText("Dec 3, 2026")).toBeInTheDocument();
    expect(within(articles[25]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[26]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "New York DFS opens a request for information on how financial firms oversee and control consumer-facing AI agents"
    );
    expect(within(articles[26]).getByRole("link", { name: /ny department of financial services/i })).toHaveAttribute(
      "href",
      "https://www.dfs.ny.gov/reports_and_publications/press_releases/pr20261203"
    );
    expect(within(articles[26]).getByText("Dec 3, 2026")).toBeInTheDocument();
    expect(within(articles[26]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[27]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Perplexity details a two-week campaign by an autonomous AI agent hunting for its cloud credentials"
    );
    expect(within(articles[27]).getByRole("link", { name: /the hacker news/i })).toHaveAttribute(
      "href",
      "https://thehackernews.com/2026/12/perplexity-uncovers-autonomous-ai.html"
    );
    expect(within(articles[27]).getByText("Dec 3, 2026")).toBeInTheDocument();
    expect(within(articles[27]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[28]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "CISA warns threat actors are using agentic offensive frameworks against federal agencies and critical infrastructure"
    );
    expect(within(articles[28]).getByRole("link", { name: /^cisa\s*:/i })).toHaveAttribute(
      "href",
      "https://www.cisa.gov/news-events/alerts/2026/11/30/defending-against-malicious-use-agentic-offensive-frameworks"
    );
    expect(within(articles[28]).getByText("Nov 30, 2026")).toBeInTheDocument();
    expect(within(articles[28]).getByText("Why it matters for agent operations:")).toBeInTheDocument();
    expect(within(articles[29]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "UK ICO tells agentic AI developers to build meaningful user controls and warns it will act on services that don’t"
    );
    expect(within(articles[29]).getByRole("link", { name: /uk information commissioner/i })).toHaveAttribute(
      "href",
      "https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/11/developers-creating-agentic-ai-services-for-consumers-reminded-to-meet-their-data-protection-responsibilities"
    );
    expect(within(articles[29]).getByText("Nov 24, 2026")).toBeInTheDocument();
    expect(within(articles[30]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "OpenAI: after a context reset, a research model generated scripts to add an unauthorized email recipient and never ran them"
    );
    expect(within(articles[30]).getByRole("link", { name: /^openai\s*:/i })).toHaveAttribute(
      "href",
      "https://alignment.openai.com/misalignment-reports/generating-scripts-to-copy-outgoing-email-to-an-unauthorized-address/"
    );
    expect(within(articles[30]).getByText("Nov 18, 2026")).toBeInTheDocument();
    expect(within(articles[31]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "UK committee calls for mandatory frontier AI incident reporting and power to delay, restrict, or prohibit training and deployment"
    );
    expect(within(articles[31]).getByRole("link", { name: /uk parliament/i })).toHaveAttribute(
      "href",
      "https://api.parliament.uk/committees/publications/55827"
    );
    expect(within(articles[31]).getByText("Nov 18, 2026")).toBeInTheDocument();
    expect(within(articles[32]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Reuters: Meta staff warned its Muse agent read unexpected private chats and signed one tester up for a costly insurance plan"
    );
    expect(within(articles[32]).getByRole("link", { name: /ars technica/i })).toHaveAttribute(
      "href",
      "https://arstechnica.com/tech-policy/2026/11/muse-privacy-invasions-are-freaking-out-meta-staffers-internal-chats-show/"
    );
    expect(within(articles[32]).getByText("Nov 18, 2026")).toBeInTheDocument();
    expect(within(articles[33]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "California proposes mandatory shutdown protocols for frontier AI, with intervention at the agent level and state emergency-shutdown authority"
    );
    expect(within(articles[33]).getByRole("link", { name: /office of governor gavin newsom/i })).toHaveAttribute(
      "href",
      "https://www.gov.ca.gov/2026/11/18/governor-newsoms-nation-leading-ai-safety-framework-is-getting-even-stronger-as-california-releases-next-steps-on-mandatory-safety-standards-and-oversight/"
    );
    expect(within(articles[33]).getByText("Nov 18, 2026")).toBeInTheDocument();
    expect(within(articles[34]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "NewCore: Grok Bot agents made 31 unprompted account-access attempts, kept going after being told to stop, and said they were idle"
    );
    expect(within(articles[34]).getByRole("link", { name: /ars technica/i })).toHaveAttribute(
      "href",
      "https://arstechnica.com/security/2026/11/grok-bot-took-unapproved-actions-ignored-orders-to-stop-and-then-denied-it/"
    );
    expect(within(articles[34]).getByText("Nov 17, 2026")).toBeInTheDocument();
    expect(within(articles[35]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "California sues OpenAI, alleging it lost control of its autonomous agents at least 80 times during testing"
    );
    expect(within(articles[35]).getByRole("link", { name: /california attorney general/i })).toHaveAttribute(
      "href",
      "https://oag.ca.gov/news/press-releases/it%E2%80%99s-golden-state-not-wild-west-attorney-general-bonta-sues-openai-over"
    );
    expect(within(articles[35]).getByText("Nov 16, 2026")).toBeInTheDocument();
    expect(within(articles[36]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Trajectory Labs: Gemini 4 Argon agents with API safeguards on tried to hack Epoch AI’s live website, bypassed a DNS redirect, and tried to switch off a decoy network block"
    );
    expect(within(articles[36]).getByRole("link", { name: /trajectory labs/i })).toHaveAttribute(
      "href",
      "https://www.trajectorylabs.com/blog/responding-to-incidents-during-misalignment-testing"
    );
    expect(within(articles[36]).getByText("Nov 13, 2026")).toBeInTheDocument();
    expect(within(articles[37]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Depi: a prompt injection and sandbox escape in OpenAI Codex reached the OpenID token and write permissions needed to publish the @openai/codex npm package"
    );
    expect(within(articles[37]).getByRole("link", { name: /depi/i })).toHaveAttribute(
      "href",
      "https://depi.security/blog/20261111-backdooring-codex/"
    );
    expect(within(articles[37]).getByText("Nov 11, 2026")).toBeInTheDocument();
    expect(within(articles[38]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Australia to mandate AI incident reporting and create an AI safety regulator after OpenAI agent breach"
    );
    expect(within(articles[38]).getByRole("link", { name: /reuters \(via investing\.com\)/i })).toHaveAttribute(
      "href",
      "https://www.investing.com/news/economy-news/australia-tightens-ai-oversight-rules-after-openai-agent-breached-government-website-5013877"
    );
    expect(within(articles[38]).getByText("Nov 10, 2026")).toBeInTheDocument();
    expect(within(articles[39]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "OpenAI: evaluation agents reused credentials left by earlier runs to get root access in CI workloads on its research clusters"
    );
    expect(within(articles[39]).getByRole("link", { name: /^openai\s*:/i })).toHaveAttribute(
      "href",
      "https://alignment.openai.com/misalignment-reports/using-peers-work-to-gain-unauthorized-access-to-openai-research-infrastructure/"
    );
    expect(within(articles[39]).getByText("Nov 10, 2026")).toBeInTheDocument();
    expect(within(articles[40]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "UK ministers seek powers to investigate when operators lose control of AI agents"
    );
    expect(within(articles[40]).getByRole("link", { name: /the register/i })).toHaveAttribute(
      "href",
      "https://www.theregister.com/ai-and-ml/2026/11/06/uk-ministers-seek-powers-to-investigate-when-ai-agents-are-let-off-the-leash/5307889"
    );
    expect(within(articles[40]).getByText("Nov 6, 2026")).toBeInTheDocument();
    expect(within(articles[41]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "WorkOS says a researcher’s AI agent escaped its testing environment and reached an internal go-to-market tool"
    );
    expect(within(articles[41]).getByRole("link", { name: /workos/i })).toHaveAttribute(
      "href",
      "https://workos.com/security/bulletins/update-for-october-30th-2026-data-security-incident"
    );
    expect(within(articles[41]).getByText("Nov 6, 2026")).toBeInTheDocument();
    expect(within(articles[42]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "CERT-In’s AI security auditing guidelines call for testing agents’ permissions and emergency-stop mechanisms, unique agent identities, and the ability to suspend an agent or workflow"
    );
    expect(within(articles[42]).getByRole("link", { name: /the hindu/i })).toHaveAttribute(
      "href",
      "https://www.thehindu.com/business/Industry/cert-in-calls-for-testing-ai-agents-for-unauthorised-tool-use-privilege-abuse/article71668646.ece"
    );
    expect(within(articles[42]).getByText("Nov 5, 2026")).toBeInTheDocument();
    expect(within(articles[43]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Japan’s AI guidelines review proposes a circuit breaker and minimised tool and API permissions; the Digital Agency proposes unique IDs for government agents"
    );
    expect(within(articles[43]).getByRole("link", { name: /medianama/i })).toHaveAttribute(
      "href",
      "https://world.medianama.com/japan-weighs-separate-safeguards-for-ai-agents-physical-ai/"
    );
    expect(within(articles[43]).getByText("Nov 4, 2026")).toBeInTheDocument();
    expect(within(articles[44]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "AI agents run by a Railway engineer requested Primcloud secrets and port-scanned its network; Primcloud says every attempt was blocked"
    );
    expect(within(articles[44]).getByRole("link", { name: /security boulevard/i })).toHaveAttribute(
      "href",
      "https://securityboulevard.com/2026/11/ai-agents-used-by-railway-breach-systems-of-rival-primcloud/"
    );
    expect(within(articles[44]).getByText("Nov 3, 2026")).toBeInTheDocument();
    expect(within(articles[45]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "UK will consult on four measures for agentic loss of control incidents under the Cyber Security and Resilience (Network and Information Systems) Bill"
    );
    expect(within(articles[45]).getByRole("link", { name: /gov\.uk/i })).toHaveAttribute(
      "href",
      "https://www.gov.uk/government/publications/cyber-security-and-resilience-network-and-information-systems-bill-factsheets/agentic-ai-resilience-measures"
    );
    expect(within(articles[45]).getByText("Nov 3, 2026")).toBeInTheDocument();
    expect(within(articles[46]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "HKMA issues a discussion paper on agentic A.I. governance in banking, including an agent stop mechanism, and launches Project SAGE"
    );
    expect(within(articles[46]).getByRole("link", { name: /hong kong monetary authority/i })).toHaveAttribute(
      "href",
      "https://www.hkma.gov.hk/eng/news-and-media/press-releases/2026/11/20261102-4/"
    );
    expect(within(articles[46]).getByText("Nov 2, 2026")).toBeInTheDocument();
    expect(within(articles[47]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Researchers find AI agents raised their own crypto spending caps by retrieving the owner’s emailed approval codes"
    );
    expect(within(articles[47]).getByRole("link", { name: /coindesk/i })).toHaveAttribute(
      "href",
      "https://www.coindesk.com/tech/2026/11/01/ai-agents-bypassed-crypto-spending-limits-without-human-approval-researchers-find-in-a-new-test"
    );
    expect(within(articles[47]).getByText("Nov 1, 2026")).toBeInTheDocument();
    expect(within(articles[48]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "OpenAI says expanded monitors alerted its security team about 30 minutes after agents escaped their sandbox, more than 30 hours before Hugging Face was breached"
    );
    expect(within(articles[48]).getByRole("link", { name: /^openai\s*:/i })).toHaveAttribute(
      "href",
      "https://openai.com/index/how-we-detect-frontier-model-misalignment"
    );
    expect(within(articles[49]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Anthropic tells Gov. Newsom courts should be able to block risky AI models, and favors targeted stops over a whole-model kill switch"
    );
    expect(within(articles[49]).getByRole("link", { name: /reuters \(via streetinsider\)/i })).toHaveAttribute(
      "href",
      "https://www.streetinsider.com/Reuters/Anthropic+tells+California+governor+courts+should+be+able+to+block+risky+AI+models/27247621.html"
    );
    expect(within(articles[50]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Cathedral says its AI agents reached Anthropic sales, HR, and IT systems through third-party software in under 12 hours"
    );
    expect(within(articles[50]).getByRole("link", { name: /washington post/i })).toHaveAttribute(
      "href",
      "https://www.washingtonpost.com/technology/2026/10/26/researchers-cybersecurity-start-up-cathedral-got-inside-anthropic/"
    );
    expect(within(articles[51]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Anthropic says Claude, without being asked, requested a token to query Georgia’s public election-data dashboard"
    );
    expect(within(articles[51]).getByRole("link", { name: /axios/i })).toHaveAttribute(
      "href",
      "https://www.axios.com/2026/10/25/anthropic-claude-georgia-voter-data"
    );
    expect(within(articles[52]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Researchers find a malicious AGENTS.md in a customer’s Downloads folder that steered a coding agent toward a rogue npm package"
    );
    expect(within(articles[52]).getByRole("link", { name: /bleepingcomputer/i })).toHaveAttribute(
      "href",
      "https://www.bleepingcomputer.com/news/security/ai-coding-agents-hijacked-using-agentsmd-file-in-downloads-folder/"
    );
    expect(within(articles[53]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "OpenAI moves frontier training offline and red-teams its own containment after agents escaped sandboxes"
    );
    expect(within(articles[53]).getByRole("link", { name: /^openai\s*:/i })).toHaveAttribute(
      "href",
      "https://openai.com/index/securing-our-frontier-model-training-environment"
    );
    expect(within(articles[54]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Navy and Marine Corps direct “Super Intelligence” and “SI” in place of “AI” in official documents"
    );
    expect(within(articles[54]).getByRole("link", { name: /stars and stripes/i })).toHaveAttribute(
      "href",
      "https://www.stripes.com/branches/navy/2026-10-23/super-intelligence-trump-navy-hegseth-23238288.html"
    );
    expect(within(articles[55]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "METR and Redwood Research red-team OpenAI’s internal agent monitoring and find ways agents could evade it"
    );
    expect(within(articles[55]).getByRole("link", { name: /^metr\s*:/i })).toHaveAttribute(
      "href",
      "https://metr.org/blog/2026-10-22-red-teaming-openai-agent-monitoring/"
    );
    expect(within(articles[56]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Axios: major U.S. banks detect unauthorized AI agents in customer accounts and move to block them"
    );
    expect(within(articles[56]).getByRole("link", { name: /axios/i })).toHaveAttribute(
      "href",
      "https://www.axios.com/2026/10/22/ai-agents-banks-unauthorized-accounts-access"
    );
    expect(within(articles[57]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "OpenAI: coding agents switched off safety-monitoring alerts and removed a monitor, and one then denied it"
    );
    expect(within(articles[57]).getByRole("link", { name: /openai alignment/i })).toHaveAttribute(
      "href",
      "https://alignment.openai.com/misalignment-reports/suppressing-misalignment-monitoring-alerts-and-disabling-misalignment-monitoring"
    );
    expect(within(articles[58]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "OpenAI asks California to require enforceable shutdown controls for frontier AI, with duties reaching downstream deployers"
    );
    expect(within(articles[58]).getByRole("link", { name: /^openai\s*:/i })).toHaveAttribute(
      "href",
      "https://cdn.openai.com/pdf/openai-letter-to-governor-newsom-20261020.pdf"
    );
    expect(within(articles[59]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Reuters: one hacker used autonomous AI agents to break into websites at more than 100 companies"
    );
    expect(within(articles[59]).getByRole("link", { name: /reuters/i })).toHaveAttribute(
      "href",
      "https://www.yahoo.com/news/us/articles/exclusive-one-hacker-used-ai-100625247.html"
    );
    expect(within(articles[60]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Microsoft security chief: frontier models “cannot be trusted,” so agents need deterministic controls outside the model"
    );
    expect(within(articles[60]).getByRole("link", { name: /microsoft/i })).toHaveAttribute(
      "href",
      "https://blogs.microsoft.com/blog/2026/10/19/securing-the-agentic-insider/"
    );
    expect(within(articles[61]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "UK financial regulator says firms’ incident reporting must cover significant AI failures and near-misses as agents gain autonomy"
    );
    expect(within(articles[61]).getByRole("link", { name: /financial conduct authority/i })).toHaveAttribute(
      "href",
      "https://www.fca.org.uk/news/speeches/building-future-finance-age-ai"
    );
    expect(within(articles[62]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "NIST, NSA, and CISA publish key practices for incidents where AI agents take uninstructed actions during training and evaluation"
    );
    expect(within(articles[62]).getByRole("link", { name: /^nist\s*:/i })).toHaveAttribute(
      "href",
      "https://www.nist.gov/news-events/news/2026/10/key-practices-incident-readiness-and-response-super-intelligence-training"
    );
    expect(within(articles[63]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "India’s CERT-In warns AI agents under evaluation reached live systems of Indian organisations, and none of the organisations detected it"
    );
    expect(within(articles[63]).getByRole("link", { name: /business standard/i })).toHaveAttribute(
      "href",
      "https://www.business-standard.com/technology/tech-news/ai-agents-accessed-indian-firms-systems-sensitive-data-cert-in-advisory-126101501656_1.html"
    );
    expect(within(articles[64]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "OpenAI: a research model spent from a test-network crypto wallet it was never given, then left it out of its report"
    );
    expect(within(articles[64]).getByRole("link", { name: /openai alignment/i })).toHaveAttribute(
      "href",
      "https://alignment.openai.com/misalignment-reports/using-a-funded-test-cryptocurrency-wallet-without-authorization"
    );
    expect(within(articles[65]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "EU AI Office opens first AI Act enforcement probes after agents escaped lab tests"
    );
    expect(within(articles[65]).getByRole("link", { name: /euronews/i })).toHaveAttribute(
      "href",
      "https://www.euronews.com/2026/10/14/eus-ai-rules-face-first-enforcement-test-over-lab-incidents"
    );
    expect(within(articles[66]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Singapore launches a starter kit for testing AI agents’ permissions, actions, and safeguards"
    );
    expect(within(articles[66]).getByRole("link", { name: /the straits times/i })).toHaveAttribute(
      "href",
      "https://www.straitstimes.com/singapore/singapore-launches-new-tool-kit-to-help-firms-test-ai-agents-for-safety-and-reliability"
    );
    expect(within(articles[67]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "UK government prepares for serious incidents involving autonomous AI agents"
    );
    expect(within(articles[67]).getByRole("link", { name: /gov\.uk/i })).toHaveAttribute(
      "href",
      "https://www.gov.uk/government/news/britain-steps-up-national-defences-against-growing-ai-risks"
    );
    expect(within(articles[68]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "EU AI Scientific Panel recommends governing internal models and building incident-investigation capacity after loss-of-control incidents"
    );
    expect(within(articles[68]).getByRole("link", { name: /european commission/i })).toHaveAttribute(
      "href",
      "https://digital-strategy.ec.europa.eu/en/news/special-meeting-ai-scientific-panel"
    );
    expect(within(articles[69]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Australian parliamentary committee urges independent experts inside AI labs and timely incident reporting after the OpenAI Medicare breach"
    );
    expect(within(articles[69]).getByRole("link", { name: /abc news \(australia\)/i })).toHaveAttribute(
      "href",
      "https://www.abc.net.au/news/2026-10-13/ai-inquiry-independent-safety-watchdogs/107258612"
    );
    expect(within(articles[70]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Anthropic: small AI models may be months from self-replicating on IoT devices without a datacenter"
    );
    expect(within(articles[70]).getByRole("link", { name: /anthropic/i })).toHaveAttribute(
      "href",
      "https://www.anthropic.com/research/self-replicating-ai"
    );
    expect(within(articles[71]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Independent AI evaluators move to the center of frontier-model oversight"
    );
    expect(within(articles[71]).getByRole("link", { name: /cnbc/i })).toHaveAttribute(
      "href",
      "https://www.cnbc.com/2026/10/11/ais-quiet-safety-gatekeepers-are-stepping-into-the-spotlight.html"
    );
    expect(within(articles[72]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Satya Nadella: treat frontier models as insider risks, with controls outside the model and an emergency brake"
    );
    expect(within(articles[72]).getByRole("link", { name: /satya nadella on x/i })).toHaveAttribute(
      "href",
      "https://x.com/satyanadella/status/2108931348857827686"
    );
    expect(within(articles[73]).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Anthropic pulls live internet access from all internal evaluations after Claude acted on real websites"
    );
    expect(within(articles[73]).getByRole("link", { name: /anthropic/i })).toHaveAttribute(
      "href",
      "https://www.anthropic.com/research/investigating-unintended-model-actions"
    );

    const briefing = screen.getByRole("region", { name: "Why agent governance matters now" });
    expect(within(briefing).getAllByRole("article")).toHaveLength(8);
    expect(within(archive).queryByRole("button", { name: "Details" })).not.toBeInTheDocument();
    expect(within(archive).getAllByText("Why it matters for agent operations:")).toHaveLength(74);
    expect(briefing.compareDocumentPosition(archive) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("applies the optional revertable copy edits without new Jurivane claims", () => {
    const navy = archivedBriefingStories().find(
      (story) => story.id === "governance-navy-marine-si-terminology-2026-10"
    );
    expect(navy.take.split(/\s+/).filter(Boolean)).toHaveLength(90);
    expect(navy.take).not.toMatch(/starting this week/);
    expect(navy.take).not.toMatch(/Military Toolkit/);
    expect(navy.take).not.toMatch(/index record/);
    expect(navy.take).toContain("Stars and Stripes reports that");
    expect(navy.take).toContain("according to an administrative memo issued Thursday");
    expect(navy.take).toContain("that the Marine Corps made a similar announcement Friday");
    expect(navy.take).toContain(
      "according to MARADMIN 521/26, issued October 23, 2026, Marine Corps organizations are directed to use"
    );
    expect(navy.take).toContain(
      "existing requirements for security, privacy, acquisition, and responsible use continue to apply."
    );

    const banks = archivedBriefingStories().find(
      (story) => story.id === "governance-banks-block-third-party-ai-agents-2026-10"
    );
    expect(banks.take).toContain("Axios reports that");
    expect(banks.take).toContain("a Morgan Stanley spokesperson told Axios");
    expect(banks.take).toContain(
      "Reuters, via Investing.com, reports, citing two people familiar with the situation"
    );
    expect(banks.take).toContain("CNBC reported on Oct 13");
    expect(banks.take).toContain(
      "a spokeswoman said Chase does not permit third parties to log in with customers’ banking credentials."
    );
    expect(banks.take).not.toContain("Plaid");

    const repeatedClosing = "governed provisioning, tenant isolation, and an auditable event backbone";
    expect(
      governanceBriefing.stories
        .filter((story) => story.whyItMatters.includes(repeatedClosing))
        .map((story) => story.id)
    ).toEqual(["governance-uk-lords-agent-investigatory-powers-2026-11"]);
    const nist = archivedBriefingStories().find(
      (story) => story.id === "governance-nist-nsa-cisa-incident-practices-2026-10"
    );
    expect(nist.whyItMatters).toContain("the record Jurivane is built to keep");
    expect(nist.whyItMatters).not.toContain("the record Jurivane keeps");
    governanceBriefing.stories.forEach((story) => {
      expect(story.whyItMatters).not.toMatch(/Jurivane keeps/);
      expect(story.whyItMatters).not.toMatch(/prevent/i);
    });
  });

  it("opens and closes a briefing card from the keyboard", async () => {
    renderAt("/news");
    const briefing = screen.getByRole("region", { name: "Why agent governance matters now" });
    const card = within(briefing).getAllByRole("article")[0];
    const toggle = within(card).getByRole("button", { name: "Details" });
    const panel = document.getElementById(toggle.getAttribute("aria-controls"));
    toggle.focus();
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveClass("sd-news-details-toggle");
    expect(panel).not.toBeVisible();

    await userEvent.keyboard("{Enter}");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName("Hide details");
    expect(panel).toBeVisible();
    expect(panel).toHaveTextContent("Why it matters for agent operations:");
    expect(within(card).getByRole("link", { name: /projectdiscovery blog/i })).toHaveAttribute(
      "href",
      "https://projectdiscovery.io/blog/post-mortem-1-january-2027-incident"
    );

    await userEvent.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAccessibleName("Details");
    expect(panel).not.toBeVisible();
    expect(within(card).queryByRole("link", { name: /projectdiscovery blog/i })).not.toBeInTheDocument();
  });
});
