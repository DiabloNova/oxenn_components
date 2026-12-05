export type MatchboxNavigationRequest = { target: number; steps: number; source: "user" | "autoplay" };
export declare function normalizeTint(value: string | undefined, fallback: string): string;
export declare function readable(hex: string): string;
export declare function shade(hex: string, amount: number): string;
export declare function signedOffset(itemIndex: number, activeIndex: number, itemCount: number): number;
export declare function hasWrapped(itemIndex: number, fromIndex: number, toIndex: number, itemCount: number, preferredDirection?: number): boolean;
export declare function queueNavigation(pending: MatchboxNavigationRequest | null, currentIndex: number, direction: number, targetIndex: number | undefined, source: "user" | "autoplay", itemCount: number): MatchboxNavigationRequest | null;
export declare function shouldRunNavigation(request: MatchboxNavigationRequest | null, autoplayAllowed: boolean): boolean;
