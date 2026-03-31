"use client";
import { useState } from "react";
import Pipeline from "@/components/Pipeline";
import StagePanel from "@/components/StagePanel";
import ChatInterface from "@/components/ChatInterface";
import { SearchConfig } from "@/lib/prompts";
import { StageId } from "@/lib/stages";

const DEFAULT_CONFIG: SearchConfig = {
  mode: "rent",
  location: "",
  minBeds: 2,
  minBaths: 1,
  maxPrice: 2500,
  parkingType: "any",
};

export default function Home() {
  const [config, setConfig] = useState<SearchConfig>(DEFAULT_CONFIG);
  const [activeStage, setActiveStage] = useState<StageId>(1);
  const [completedStages, setCompletedStages] = useState<Set<StageId>>(new Set());

  function handleStageComplete(stage: StageId) {
    setCompletedStages((prev) => new Set([...prev, stage]));
  }

  function handleStageClick(id: StageId) {
    setActiveStage(id);
  }

  return (
    <div className="flex flex-col h-full bg-stone-50">

      {/* ── Top header ── */}
      <header className="bg-white border-b border-gray-200 px-4 py-2.5 flex items-center justify-between gap-4 shrink-0">
        {/* Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-navy-700 flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
              />
            </svg>
          </div>
          <div>
            <span className="font-semibold text-gray-900 text-sm leading-none">Scout</span>
            <span className="block text-[10px] text-gray-400 leading-none mt-0.5">Buyer Advocate</span>
          </div>
        </div>

        {/* Pipeline */}
        <div className="flex-1 flex justify-center">
          <Pipeline
            activeStage={activeStage}
            completedStages={completedStages}
            onStageClick={handleStageClick}
          />
        </div>

        {/* Location badge */}
        <div className="shrink-0">
          {config.location ? (
            <span className="text-xs text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full font-medium">
              {config.location}
            </span>
          ) : (
            <span className="text-xs text-gray-400 italic">No location set</span>
          )}
        </div>
      </header>

      {/* ── Main content ── */}
      <div className="flex flex-1 min-h-0">
        {/* Stage panel (left sidebar) */}
        <StagePanel
          stage={activeStage}
          config={config}
          onChange={setConfig}
        />

        {/* Chat area */}
        <main className="flex-1 flex flex-col min-w-0">
          <ChatInterface
            key={activeStage}
            config={config}
            stage={activeStage}
            onStageComplete={handleStageComplete}
          />
        </main>
      </div>
    </div>
  );
}
