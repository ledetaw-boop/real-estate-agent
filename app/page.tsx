"use client";
import { useState } from "react";
import SearchConfigPanel from "@/components/SearchConfig";
import ChatInterface from "@/components/ChatInterface";
import { SearchConfig } from "@/lib/prompts";

const DEFAULT_CONFIG: SearchConfig = {
  mode: "rent",
  location: "",
  minBeds: 2,
  minBaths: 2,
  maxPrice: 4000,
  parkingType: "any",
};

export default function Home() {
  const [config, setConfig] = useState<SearchConfig>(DEFAULT_CONFIG);

  return (
    <div className="flex h-full">
      <SearchConfigPanel config={config} onChange={setConfig} />
      <main className="flex-1 flex flex-col min-w-0">
        <ChatInterface config={config} />
      </main>
    </div>
  );
}
