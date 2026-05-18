/**
 * PkgPM Deterministic YAML formatter (FormatPM)
 * Serializes configuration and lock graphs back to strict, ordered YAML.
 */

import { YamlParser } from '../parser/yaml_parser.js';

export function formatYaml(obj, type = 'manifest') {
  if (type === 'manifest') {
    return stringifyManifest(obj);
  } else if (type === 'lockfile') {
    return stringifyLockfile(obj);
  }
  return YamlParser.stringify(obj, 0);
}

function stringifyManifest(manifest) {
  let result = "# PkgPM Canonical Manifest Standard (manifest.yaml)\n";
  result += "# -----------------------------------------------------------------------------\n";

  // 1. Mandatory Identity Order
  if (manifest.name) result += `name: "${manifest.name}"\n`;
  if (manifest.version) result += `version: "${manifest.version}"\n`;
  if (manifest.summary) result += `summary: "${manifest.summary}"\n`;
  if (manifest.license) result += `license: "${manifest.license}"\n`;

  // 2. Compliance Block
  if (manifest.corepm) {
    result += `corepm:\n`;
    result += `  version: "${manifest.corepm.version}"\n`;
    result += `  reference: "${manifest.corepm.reference}"\n`;
  }

  // 3. Provenance
  if (manifest.authors && Array.isArray(manifest.authors)) {
    result += `authors:\n`;
    for (const author of manifest.authors) {
      if (typeof author === 'object') {
        const fields = Object.entries(author).map(([k, v]) => `"${k}": "${v}"`).join(', ');
        result += `  - { ${fields} }\n`;
      } else {
        result += `  - "${author}"\n`;
      }
    }
  }

  if (manifest.repository) {
    result += `repository:\n`;
    result += `  type: "${manifest.repository.type}"\n`;
    result += `  url: "${manifest.repository.url}"\n`;
  }

  // 4. Alphabetically Sorted Dependency Blocks
  if (manifest.dependencies && typeof manifest.dependencies === 'object') {
    result += `dependencies:\n`;
    const sortedDeps = Object.keys(manifest.dependencies).sort();
    for (const dep of sortedDeps) {
      result += `  ${dep}: "${manifest.dependencies[dep]}"\n`;
    }
  }

  if (manifest['dev-dependencies'] && typeof manifest['dev-dependencies'] === 'object') {
    result += `dev-dependencies:\n`;
    const sortedDevs = Object.keys(manifest['dev-dependencies']).sort();
    for (const dev of sortedDevs) {
      result += `  ${dev}: "${manifest['dev-dependencies'][dev]}"\n`;
    }
  }

  // 5. Capability Sandbox Blocks
  if (manifest.metadata && typeof manifest.metadata === 'object') {
    result += `metadata:\n`;
    if (manifest.metadata.stability) {
      result += `  stability: "${manifest.metadata.stability}"\n`;
    }
    
    if (manifest.metadata.capabilities && Array.isArray(manifest.metadata.capabilities)) {
      result += `  capabilities:\n`;
      
      // Sort capability classes alphabetically (env.read -> fs.read -> fs.write -> net.outbound...)
      const sortedCaps = [...manifest.metadata.capabilities].sort((a, b) => {
        const ak = Object.keys(a)[0];
        const bk = Object.keys(b)[0];
        return ak.localeCompare(bk);
      });

      for (const cap of sortedCaps) {
        const capName = Object.keys(cap)[0];
        const capTargets = cap[capName];
        result += `    - ${capName}:\n`;
        
        if (Array.isArray(capTargets)) {
          const sortedTargets = [...capTargets].sort();
          for (const target of sortedTargets) {
            result += `        - "${target}"\n`;
          }
        } else {
          result += `        - "${capTargets}"\n`;
        }
      }
    }
  }

  return result;
}

function stringifyLockfile(lock) {
  let result = "# PkgPM Deterministic Lockfile Standard (pkg.lock)\n";
  result += "# -----------------------------------------------------------------------------\n";

  if (lock.lockfile_version) result += `lockfile_version: ${lock.lockfile_version}\n`;
  if (lock.corepm_version) result += `corepm_version: "${lock.corepm_version}"\n`;
  if (lock.generated_at) result += `generated_at: "${lock.generated_at}"\n`;

  if (lock.packages && typeof lock.packages === 'object') {
    result += `packages:\n`;
    
    // Sort packages map lexicographically by name@version key
    const sortedPkgKeys = Object.keys(lock.packages).sort();
    for (const pkgKey of sortedPkgKeys) {
      const pkg = lock.packages[pkgKey];
      result += `  ${pkgKey}:\n`;
      result += `    resolved: "${pkg.resolved}"\n`;
      result += `    integrity: "${pkg.integrity}"\n`;
      result += `    signature: "${pkg.signature}"\n`;

      if (pkg.dependencies && typeof pkg.dependencies === 'object') {
        result += `    dependencies:\n`;
        const sortedDeps = Object.keys(pkg.dependencies).sort();
        for (const dep of sortedDeps) {
          result += `      ${dep}: "${pkg.dependencies[dep]}"\n`;
        }
      }

      if (pkg.capabilities && Array.isArray(pkg.capabilities)) {
        result += `    capabilities:\n`;
        const sortedCaps = [...pkg.capabilities].sort((a, b) => {
          const ak = Object.keys(a)[0];
          const bk = Object.keys(b)[0];
          return ak.localeCompare(bk);
        });

        for (const cap of sortedCaps) {
          const capName = Object.keys(cap)[0];
          const capTargets = cap[capName];
          result += `      - ${capName}:\n`;
          if (Array.isArray(capTargets)) {
            const sortedTargets = [...capTargets].sort();
            for (const target of sortedTargets) {
              result += `          - "${target}"\n`;
            }
          } else {
            result += `          - "${capTargets}"\n`;
          }
        }
      }
    }
  }

  return result;
}
