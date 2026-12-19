import "server-only";
import { cache } from "react";
import { requireRole } from "@/lib/auth/guard";

export const getFacultyProfile = cache(() => requireRole(["FACULTY"]));
