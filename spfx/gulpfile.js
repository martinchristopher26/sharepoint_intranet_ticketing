'use strict';

const build = require('@microsoft/sp-build-web');

build.addSuppressRule('Warning - [sass] ');

const eslintPlugin = require('@microsoft/eslint-plugin-spfx');
build.configureWebpack.mergeConfig({
  additionalConfiguration: (generatedConfiguration) => {
    return generatedConfiguration;
  },
});

build.initialize(require('gulp'));
