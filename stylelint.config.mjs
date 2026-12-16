export default {
  extends: 'stylelint-config-standard',
  rules: {
    'declaration-no-important': true,
    'selector-max-id': 0,
    'selector-max-specificity': '0,4,2',
    'selector-class-pattern': '^[a-z][a-z0-9-]*$',
    'color-named': 'never',
    'declaration-property-value-disallowed-list': { '/^transition(-property)?$/': ['/\\ball\\b/'] },
  },
}
