exports.onBeforeBuild = async function (options) {
    options.useSplashScreen = false;
    options.splashScreen = {
        ...options.splashScreen,
        totalTime: 0,
        logo: { type: "none" },
    };
};

exports.onBeforeCompressSettings = async function (_options, result) {
    result.settings.splashScreen = {
        ...result.settings.splashScreen,
        totalTime: 0,
        logo: { type: "none" },
    };
};
