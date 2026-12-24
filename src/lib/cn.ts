// From ui lab by Yash Bavadiya (xevrion). MIT, see ../lab/LICENSE.
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
