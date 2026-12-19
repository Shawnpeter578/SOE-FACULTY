"use client";

import { createContext } from "react";

// Keep unsent messages only while this event is open.
export const DraftsContext = createContext<Map<string, string> | null>(null);
