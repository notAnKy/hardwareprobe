import type { Metadata } from "next";
import { GpuTester } from "@/components/gpu/gpu-tester";
import { ToolPage } from "@/components/tool-page";
import { toolBySlug } from "@/lib/tools";

const tool = toolBySlug("gpu")!;

export const metadata: Metadata = {
  title: "GPU Tester",
  description:
    "Identify the graphics adapter your browser is using, inspect WebGL and WebGPU limits and extensions, measure display refresh rate, and run a sustained shader load with frame-time capture.",
};

export default function GpuPage() {
  return (
    <ToolPage title="GPU" accent="Tester" tagline={tool.tagline} icon={tool.icon}>
      <GpuTester />
    </ToolPage>
  );
}
