"use client";
import { STAGES, StageId } from "@/lib/stages";

interface Props {
  activeStage: StageId;
  completedStages: Set<StageId>;
  onStageClick: (id: StageId) => void;
}

export default function Pipeline({ activeStage, completedStages, onStageClick }: Props) {
  return (
    <div className="flex items-center gap-0 overflow-x-auto no-scrollbar">
      {STAGES.map((stage, idx) => {
        const isActive = stage.id === activeStage;
        const isCompleted = completedStages.has(stage.id);
        const isAccessible = stage.id === 1 || completedStages.has((stage.id - 1) as StageId) || completedStages.has(stage.id);

        return (
          <div key={stage.id} className="flex items-center">
            {/* Connector line */}
            {idx > 0 && (
              <div
                className={`w-6 h-px shrink-0 transition-colors duration-300 ${
                  completedStages.has((stage.id - 1) as StageId) ? "bg-navy-400" : "bg-gray-200"
                }`}
              />
            )}

            {/* Stage button */}
            <button
              onClick={() => isAccessible && onStageClick(stage.id)}
              disabled={!isAccessible}
              title={stage.description}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 shrink-0 ${
                isActive
                  ? "bg-navy-700 text-white shadow-sm"
                  : isCompleted
                  ? "bg-navy-100 text-navy-700 hover:bg-navy-200 cursor-pointer"
                  : isAccessible
                  ? "bg-gray-100 text-gray-600 hover:bg-gray-200 cursor-pointer"
                  : "bg-gray-50 text-gray-300 cursor-not-allowed"
              }`}
            >
              {/* Step indicator */}
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                  isActive
                    ? "bg-white text-navy-700"
                    : isCompleted
                    ? "bg-navy-500 text-white"
                    : "bg-gray-300 text-gray-500"
                }`}
              >
                {isCompleted && !isActive ? (
                  <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  stage.id
                )}
              </span>
              <span className="hidden sm:inline">{stage.shortLabel}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
