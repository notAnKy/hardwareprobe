import type { Metadata } from "next";
import { KeyboardTester } from "@/components/keyboard/keyboard-tester";
import { ToolPage } from "@/components/tool-page";
import { toolBySlug } from "@/lib/tools";

const tool = toolBySlug("keyboard")!;

export const metadata: Metadata = {
  title: "Keyboard Tester",
  description:
    "Test every key on your keyboard. Watch keys light up as you press them, find dead or stuck switches, measure n-key rollover and inspect raw key codes.",
};

export default function KeyboardPage() {
  return (
    <ToolPage title="Keyboard" accent="Tester" tagline={tool.tagline} icon={tool.icon}>
      <KeyboardTester />
    </ToolPage>
  );
}
