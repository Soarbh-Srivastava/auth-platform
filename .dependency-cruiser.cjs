module.exports = {
  forbidden: [
    {
      name: "no-circular-dependencies",
      severity: "error",
      from: {},
      to: {
        circular: true,
      },
    },

    {
      name: "domain-no-outward-dependencies",
      severity: "error",
      from: {
        path: "^apps/api/src/modules/[^/]+/domain/",
      },
      to: {
        path: "^apps/api/src/(modules/[^/]+/(application|infrastructure|presentation)|config|infrastructure|shared|composition)/",
      },
    },

    {
      name: "application-no-infrastructure",
      severity: "error",
      from: {
        path: "^apps/api/src/modules/[^/]+/application/",
      },
      to: {
        path: "^apps/api/src/(modules/[^/]+/(infrastructure|presentation)|infrastructure|config)/",
      },
    },

    {
      name: "infrastructure-no-presentation",
      severity: "error",
      from: {
        path: "^apps/api/src/modules/[^/]+/infrastructure/",
      },
      to: {
        path: "^apps/api/src/modules/[^/]+/presentation/",
      },
    },

    {
      name: "presentation-no-infrastructure",
      severity: "error",
      from: {
        path: "^apps/api/src/modules/[^/]+/presentation/",
      },
      to: {
        path: "^apps/api/src/modules/[^/]+/infrastructure/",
      },
    },
  ],
};
