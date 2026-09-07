import type { Metadata } from "next";
import { GamepadTester } from "@/components/gamepad/gamepad-tester";
import { ToolPage } from "@/components/tool-page";
import { toolBySlug } from "@/lib/tools";

const tool = toolBySlug("gamepad")!;

export const metadata: Metadata = {
  title: "Gamepad Tester",
  description:
    "Test any wired or wireless controller in the browser. Live button, stick and trigger readouts, stick drift and circularity analysis, and a rumble test for PlayStation, Xbox, Switch and generic pads.",
};

export default function GamepadPage() {
  return (
    <ToolPage title="Gamepad" accent="Tester" tagline={tool.tagline} icon={tool.icon}>
      <GamepadTester />
    </ToolPage>
  );
}
