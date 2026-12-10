(function (global) {
  'use strict';

  var App = global.App = global.App || {};

  App.createEmptyData = function () {
    return {
      members: [],
      absences: [],
      coverageRules: [],
      settings: {
        customHolidays: [],
        alertOnlyWorkingDays: true
      },
      demoUserId: null
    };
  };

  App.createSeedData = App.createEmptyData;
})(window);
