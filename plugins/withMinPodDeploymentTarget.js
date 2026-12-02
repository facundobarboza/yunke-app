const { withPodfile } = require('expo/config-plugins');

const MARKER = '# @yunke/min-pod-deployment-target';
const DEFAULT_MIN_TARGET = '15.1';

const buildSnippet = (minTarget) => `
    ${MARKER}
    # Xcode 27 rejects pod deployment targets below 15.0 (e.g. the RNCAsyncStorage resources bundle at 13.4).
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |build_config|
        current = build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if current && Gem::Version.new(current) < Gem::Version.new('${minTarget}')
          build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${minTarget}'
        end
      end
    end`;

/**
 * Raises every pod target's IPHONEOS_DEPLOYMENT_TARGET to a minimum version
 * inside the Podfile post_install hook, after react_native_post_install runs.
 */
const withMinPodDeploymentTarget = (config, { minTarget = DEFAULT_MIN_TARGET } = {}) =>
  withPodfile(config, (podfileConfig) => {
    const contents = podfileConfig.modResults.contents;
    if (contents.includes(MARKER)) return podfileConfig;

    const postInstallCall = /react_native_post_install\([\s\S]*?\n\s*\)/;
    if (!postInstallCall.test(contents)) {
      throw new Error('[withMinPodDeploymentTarget] react_native_post_install call not found in Podfile');
    }

    podfileConfig.modResults.contents = contents.replace(
      postInstallCall,
      (match) => `${match}\n${buildSnippet(minTarget)}`
    );
    return podfileConfig;
  });

module.exports = withMinPodDeploymentTarget;
