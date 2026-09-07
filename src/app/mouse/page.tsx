import type { Metadata } from "next";
import { MouseTester } from "@/components/mouse/mouse-tester";
import { ToolPage } from "@/components/tool-page";
import { toolBySlug } from "@/lib/tools";

const tool = toolBySlug("mouse")!;

export const metadata: Metadata = {
  title: "Mouse Tester",
  description:
    "Test mouse buttons, the scroll wheel and side buttons, measure the real report rate from coalesced pointer samples, and detect the switch chatter behind unwanted double-clicks.",
};

export default function MousePage() {
  return (
    <ToolPage title="Mouse" accent="Tester" tagline={tool.tagline} icon={tool.icon}>
      <MouseTester />
    </ToolPage>
  );
}
