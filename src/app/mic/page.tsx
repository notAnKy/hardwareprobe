import type { Metadata } from "next";
import { MicTester } from "@/components/mic/mic-tester";
import { ToolPage } from "@/components/tool-page";
import { toolBySlug } from "@/lib/tools";

const tool = toolBySlug("mic")!;

export const metadata: Metadata = {
  title: "Mic Tester",
  description:
    "Check your microphone in the browser: live waveform, frequency spectrum, input level in dBFS, clipping detection, device switching and a local recording you can play back.",
};

export default function MicPage() {
  return (
    <ToolPage title="Mic" accent="Tester" tagline={tool.tagline} icon={tool.icon}>
      <MicTester />
    </ToolPage>
  );
}
