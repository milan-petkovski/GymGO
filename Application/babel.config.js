function stripConsoleInProdPlugin() {
  const STRIPPED_METHODS = new Set(['log', 'info', 'debug', 'warn']);
  return {
    name: 'strip-console-in-prod',
    visitor: {
      CallExpression(path) {
        const callee = path.node.callee;
        if (
          callee &&
          callee.type === 'MemberExpression' &&
          !callee.computed &&
          callee.object &&
          callee.object.type === 'Identifier' &&
          callee.object.name === 'console' &&
          callee.property &&
          callee.property.type === 'Identifier' &&
          STRIPPED_METHODS.has(callee.property.name)
        ) {
          if (path.parentPath.isExpressionStatement()) {
            path.remove();
          } else {
            path.replaceWith({
              type: 'UnaryExpression',
              operator: 'void',
              argument: { type: 'NumericLiteral', value: 0 },
              prefix: true,
            });
          }
        }
      },
    },
  };
}

module.exports = function (api) {
  const isProd = api.cache.using(() => process.env.NODE_ENV === 'production');
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      'nativewind/babel',
      ...(isProd ? [stripConsoleInProdPlugin] : []),
    ],
  };
};
