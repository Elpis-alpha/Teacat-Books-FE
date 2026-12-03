/**
 * Compatibility shim: the navigation is now `TopBar` (and `MobileTabBar`).
 * Old screens import `NavBarPlaceholder`; the top bar is sticky, so no spacer
 * is needed and it renders nothing.
 */
import TopBar from "./TopBar";

export default TopBar;

export const NavBarPlaceholder = () => null;
