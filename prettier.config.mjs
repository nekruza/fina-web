/**
 * Prettier owns formatting; ESLint (with eslint-config-prettier) owns everything
 * else. 120 columns matches the code as it was written: long Tailwind class
 * strings would otherwise wrap on almost every component.
 *
 * @type {import("prettier").Config}
 */
const config = {
  printWidth: 120,
};

export default config;
