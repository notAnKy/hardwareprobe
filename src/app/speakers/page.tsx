import type { Metadata } from "next";
import { SpeakerTester } from "@/components/speakers/speaker-tester";
import { ToolPage } from "@/components/tool-page";
import { toolBySlug } from "@/lib/tools";

const tool = toolBySlug("speakers")!;

export const metadata: Metadata = {
  title: "Speaker Tester",
  description:
    "Test your speakers or headphones in the browser: left and right channel isolation, a 20 Hz to 20 kHz sweep to find buzzing and dead ranges, a tone generator with six waveforms, and a live output meter that proves sound is being produced.",
};

export default function SpeakersPage() {
  return (
    <ToolPage title="Speaker" accent="Tester" tagline={tool.tagline} icon={tool.icon}>
      <SpeakerTester />
    </ToolPage>
  );
}
