import { onRequest as __api__accion__js_onRequest } from "/home/user/analizador-ajedrez/functions/api/[accion].js"

export const routes = [
    {
      routePath: "/api/:accion",
      mountPath: "/api",
      method: "",
      middlewares: [],
      modules: [__api__accion__js_onRequest],
    },
  ]