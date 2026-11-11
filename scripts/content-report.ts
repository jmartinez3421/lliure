import { contentManifest } from '../src/content/content-manifest'
import {
  buildContentCoverage,
  formatContentCoverage,
} from '../src/content/coverage'

process.stdout.write(
  formatContentCoverage(buildContentCoverage(contentManifest)),
)
