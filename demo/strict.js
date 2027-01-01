// Before anything uses zod: it would test whether it may write code as it runs, which williamblake.dev's security policy refuses and reports.
import { config } from "zod";

config({ jitless: true });
