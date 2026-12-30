import { lua, lauxlib, lualib, to_luastring, to_jsstring } from "fengari";

self.onmessage = (event) => {
  const source = String(event.data || "");
  if (source.length > 8000) {
    self.postMessage({ ok: false, error: "Lua source is too long." });
    return;
  }
  const L = lauxlib.luaL_newstate();
  lualib.luaL_openlibs(L);
  const status = lauxlib.luaL_dostring(L, to_luastring(source));
  if (status !== lua.LUA_OK) {
    const error = to_jsstring(lua.lua_tostring(L, -1));
    self.postMessage({ ok: false, error });
    return;
  }
  const top = lua.lua_gettop(L);
  const values = [];
  for (let i = 1; i <= top; i += 1) values.push(to_jsstring(lua.lua_tostring(L, i)));
  self.postMessage({ ok: true, output: values.join("\n") || "Lua finished with no return value." });
};
