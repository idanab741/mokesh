Face detection for the photos, so a crop never cuts the person out. Runs in api/spot-focus.js, no outside service.
faces.cjs = @vladmandic/face-api 1.7.15 (MIT) + @tensorflow/tfjs 4.22.0 (Apache-2.0), one esbuild bundle.
tfjs-backend-wasm-simd.wasm is from tfjs-backend-wasm. model.* is face-api's ssd_mobilenetv1.
