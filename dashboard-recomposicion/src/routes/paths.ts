const ROOT = '/dashboard';

export const paths = {
  login: '/login',
  signUp: '/registro',
  welcome: '/bienvenida',
  dashboard: {
    root: ROOT,
    clients: `${ROOT}/clientes`,
    diets: `${ROOT}/dietas`,
    menus: `${ROOT}/plantillas-menu`,
    calendar: `${ROOT}/calendario`,
    plans: `${ROOT}/planes`,
    reviews: `${ROOT}/avisos`,
    foods: `${ROOT}/alimentos`,
    blocks: `${ROOT}/bloques`,
    routines: `${ROOT}/rutinas`,
    subscriptions: `${ROOT}/suscripciones`,
    billing: `${ROOT}/facturacion`,
    files: `${ROOT}/archivos`,
  },
  menu: (id: string) => `${ROOT}/plantillas-menu/${id}`,
  client: (id: string) => {
    const base = `${ROOT}/clientes/${id}`;
    return {
      root: base,
      progress: `${base}/progreso`,
      habits: `${base}/habitos`,
      badges: `${base}/insignias`,
      goal: `${base}/objetivo`,
      plan: `${base}/plan`,
      blocks: `${base}/bloques`,
      foods: `${base}/alimentos`,
      micros: `${base}/micronutrientes`,
      history: `${base}/historial`,
      routine: `${base}/rutina`,
      print: `${base}/entregar`,
      calculator: `${base}/calculadora`,
      files: `${base}/archivos`,
      settings: `${base}/configuracion`,
    };
  },
};
