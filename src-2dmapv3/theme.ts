const key = "2dmapv3-theme";
export const dark = (localStorage.getItem(key) ?? document.documentElement.dataset.theme) === "dark";
// mountMapApp 会读取 data-theme 初始化调色板.
document.documentElement.dataset.theme = dark ? "dark" : "light";

export function switchTheme() {
  localStorage.setItem(key, dark ? "light" : "dark");
  location.reload();
}
