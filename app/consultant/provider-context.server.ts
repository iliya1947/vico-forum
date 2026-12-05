import { createContext } from "react-router";
import type { WorkersAiProvider } from "./workers-ai.server";
export const consultantProviderContext = createContext<WorkersAiProvider | null>(null);
