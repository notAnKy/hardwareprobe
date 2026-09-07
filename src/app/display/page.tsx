import type { Metadata } from "next";
import { DisplayTester } from "@/components/display/display-tester";
import { ToolPage } from "@/components/tool-page";
import { toolBySlug } from "@/lib/tools";

const tool = toolBySlug("display")!;

export const metadata: Metadata = {
  title: "Display Tester",
  description:
    "Test your monitor in the browser: full-screen colours for dead and stuck pixels, pure black for backlight bleed, gradients for banding, near-black and near-white steps for clipping, moving bars for ghosting, and one-pixel patterns for scaling.",
};

export default function DisplayPage() {
  return (
    <ToolPage title="Display" accent="Tester" tagline={tool.tagline} icon={tool.icon}>
      <DisplayTester />
    </ToolPage>
  );
}
