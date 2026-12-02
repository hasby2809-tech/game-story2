// Custom Ultra GLSL Shaders & Multi-Pass HDR Bloom / ACES Filmic Post-Processing
(function (A) {
  'use strict';

  const NOISE_GLSL = `
    float hash31(vec3 p) {
      p = fract(p * 0.1031);
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }
    float noise3(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
            mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
        mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
            mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
        f.z
      );
    }
    float fbm2(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += a * noise3(vec3(p, 1.7 * float(i)));
        p = rot * p * 2.03;
        a *= 0.5;
      }
      return v;
    }
  `;

  A.Shaders = {
    createSkyDome(sharedUniforms) {
      const geo = new THREE.SphereGeometry(480, 48, 32);
      const mat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTime: sharedUniforms.uTime,
          uSunDir: sharedUniforms.uSunDir,
          uDayFactor: sharedUniforms.uDayFactor,
          uBiomeColor: sharedUniforms.uBiomeSky,
          uRiftIntensity: sharedUniforms.uRiftIntensity
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uSunDir;
          uniform float uDayFactor;
          uniform vec3 uBiomeColor;
          uniform float uRiftIntensity;
          varying vec3 vDir;
          ${NOISE_GLSL}

          void main() {
            vec3 d = normalize(vDir);
            float h = clamp(d.y, 0.0, 1.0);

            vec3 dayZenith = mix(vec3(0.08, 0.22, 0.45), uBiomeColor * 0.7, 0.45);
            vec3 dayHorizon = mix(vec3(0.45, 0.62, 0.78), uBiomeColor * 1.15, 0.55);
            vec3 nightZenith = vec3(0.015, 0.02, 0.055);
            vec3 nightHorizon = mix(vec3(0.05, 0.08, 0.14), uBiomeColor * 0.35, 0.4);

            vec3 zenith = mix(nightZenith, dayZenith, uDayFactor);
            vec3 horizon = mix(nightHorizon, dayHorizon, uDayFactor);
            vec3 col = mix(horizon, zenith, pow(h, 0.55));

            // Sun & Mie Horizon Scattering
            float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
            vec3 sunGlowCol = mix(vec3(1.0, 0.42, 0.16), vec3(1.0, 0.92, 0.76), clamp(uSunDir.y * 2.0, 0.0, 1.0));
            col += sunGlowCol * pow(sunAmt, 12.0) * 0.55 * (0.3 + 0.7 * uDayFactor);
            col += vec3(1.4, 1.25, 0.95) * smoothstep(0.9982, 0.9997, sunAmt) * uDayFactor;

            // Moon glow at night
            float moonAmt = max(dot(d, -normalize(uSunDir)), 0.0);
            col += vec3(0.42, 0.62, 0.95) * pow(moonAmt, 24.0) * 0.4 * (1.0 - uDayFactor);
            col += vec3(0.9, 0.95, 1.1) * smoothstep(0.9985, 0.9996, moonAmt) * (1.0 - uDayFactor);

            // Stars
            float starMask = smoothstep(0.15, 0.65, h) * (1.0 - uDayFactor);
            float starN = hash31(floor(d * 280.0));
            float twinkle = 0.6 + 0.4 * sin(uTime * 2.5 + starN * 50.0);
            col += vec3(0.85, 0.92, 1.0) * step(0.9965, starN) * starMask * twinkle;

            // Volumetric Moving Clouds
            if (d.y > 0.02) {
              vec2 uv = d.xz / (d.y + 0.18) * 1.4 + vec2(uTime * 0.008, uTime * 0.004);
              float c = fbm2(uv * 1.8);
              float cloudAlpha = smoothstep(0.46, 0.82, c) * smoothstep(0.02, 0.25, d.y);
              vec3 cloudLit = mix(vec3(0.1, 0.13, 0.22), vec3(0.98, 0.94, 0.9), uDayFactor);
              cloudLit += sunGlowCol * pow(sunAmt, 5.0) * 0.45;
              col = mix(col, cloudLit, cloudAlpha * 0.68);
            }

            // Sky-Splitting Dimensional Veil Rift
            float riftPlane = abs(d.x * 0.65 - d.z * 0.42 + (d.y - 0.35) * 0.28 + (fbm2(d.xy * 6.0 + uTime * 0.15) - 0.5) * 0.14);
            float riftCore = exp(-riftPlane * 42.0) * smoothstep(0.05, 0.4, d.y);
            float riftHalo = exp(-riftPlane * 11.0) * smoothstep(0.02, 0.35, d.y);
            vec3 riftColor = mix(vec3(0.22, 0.82, 1.0), vec3(0.85, 0.25, 1.0), 0.5 + 0.5 * sin(uTime * 1.4 + d.y * 8.0));
            col += riftColor * (riftHalo * 0.45 + riftCore * 1.65) * uRiftIntensity;

            gl_FragColor = vec4(col, 1.0);
          }
        `
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = -10;
      return mesh;
    },

    enhanceTerrainMaterial(mat, sharedUniforms) {
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = sharedUniforms.uTime;
        shader.uniforms.uPlayerPos = sharedUniforms.uPlayerPos;

        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `
            #include <common>
            varying vec3 vWorldPos;
            varying vec3 vWorldNorm;
          `)
          .replace('#include <begin_vertex>', `
            #include <begin_vertex>
            vec4 wpCustom = modelMatrix * vec4(transformed, 1.0);
            vWorldPos = wpCustom.xyz;
            vWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
          `);

        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `
            #include <common>
            uniform float uTime;
            uniform vec3 uPlayerPos;
            varying vec3 vWorldPos;
            varying vec3 vWorldNorm;
            ${NOISE_GLSL}
          `)
          .replace('#include <color_fragment>', `
            #include <color_fragment>
            float slope = 1.0 - clamp(vWorldNorm.y, 0.0, 1.0);
            float nMacro = fbm2(vWorldPos.xz * 0.035);
            float nMicro = fbm2(vWorldPos.xz * 0.24);
            // Rock cliff detail on steep slopes
            vec3 cliffCol = vec3(0.18, 0.19, 0.22) * (0.75 + 0.5 * nMicro);
            diffuseColor.rgb *= (0.82 + 0.36 * nMacro);
            diffuseColor.rgb = mix(diffuseColor.rgb, cliffCol, smoothstep(0.22, 0.52, slope));

            // Interactive subtle trail shimmer & ground pressure darkening near Kael
            float pDist = length(vWorldPos.xz - uPlayerPos.xz);
            float footprintRing = smoothstep(2.4, 0.2, pDist);
            diffuseColor.rgb *= (1.0 - footprintRing * 0.12);
          `)
          .replace('#include <emissivemap_fragment>', `
            #include <emissivemap_fragment>
            // Glowing subterranean Veil ley-lines in Auren (z < -70) & around Rift Shrines
            float aurenMask = smoothstep(-58.0, -82.0, vWorldPos.z);
            float leyLine = smoothstep(0.92, 0.99, sin(vWorldPos.x * 0.35 + fbm2(vWorldPos.xz * 0.08) * 6.0));
            totalEmissiveRadiance += vec3(0.15, 0.72, 1.15) * leyLine * aurenMask * (0.65 + 0.35 * sin(uTime * 2.2));
          `);
      };
      mat.needsUpdate = true;
    },

    createWaterMaterial(sharedUniforms) {
      return new THREE.ShaderMaterial({
        transparent: true,
        uniforms: {
          uTime: sharedUniforms.uTime,
          uSunDir: sharedUniforms.uSunDir,
          uDayFactor: sharedUniforms.uDayFactor,
          uPlayerPos: sharedUniforms.uPlayerPos
        },
        vertexShader: `
          uniform float uTime;
          varying vec3 vWorldPos;
          varying vec3 vNormalW;
          void main() {
            vec3 pos = position;
            vec4 wp = modelMatrix * vec4(pos, 1.0);
            float w1 = sin(wp.x * 0.45 + uTime * 1.9) * cos(wp.z * 0.38 + uTime * 1.4) * 0.12;
            float w2 = sin(wp.x * 1.1 - wp.z * 0.9 + uTime * 2.8) * 0.045;
            pos.y += w1 + w2;
            wp = modelMatrix * vec4(pos, 1.0);
            vWorldPos = wp.xyz;
            float dx = cos(wp.x * 0.45 + uTime * 1.9) * 0.055;
            float dz = sin(wp.z * 0.38 + uTime * 1.4) * 0.055;
            vNormalW = normalize(vec3(-dx, 1.0, -dz));
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uSunDir;
          uniform float uDayFactor;
          uniform vec3 uPlayerPos;
          varying vec3 vWorldPos;
          varying vec3 vNormalW;
          ${NOISE_GLSL}

          void main() {
            vec3 V = normalize(cameraPosition - vWorldPos);
            vec2 uv1 = vWorldPos.xz * 0.18 + vec2(uTime * 0.05, uTime * 0.03);
            vec2 uv2 = vWorldPos.xz * 0.31 - vec2(uTime * 0.04, uTime * 0.06);
            float n = fbm2(uv1) * 0.6 + fbm2(uv2) * 0.4;
            vec3 N = normalize(vNormalW + vec3((n - 0.5) * 0.35, 0.0, (fbm2(uv2 + 4.1) - 0.5) * 0.35));

            float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
            // Swamp toxic emerald glow in Vharun region (x < -45)
            float swampMask = smoothstep(-35.0, -70.0, vWorldPos.x);
            vec3 waterDeep = mix(vec3(0.03, 0.14, 0.22), vec3(0.04, 0.18, 0.09), swampMask);
            vec3 skyRefl = mix(vec3(0.08, 0.13, 0.22), vec3(0.45, 0.68, 0.85), uDayFactor);
            vec3 col = mix(waterDeep, skyRefl, fresnel * 0.78);

            // Animated Caustic Shimmer
            float caustic = pow(clamp(1.0 - abs(sin(n * 14.0 + uTime * 1.6)), 0.0, 1.0), 4.0);
            vec3 causticCol = mix(vec3(0.25, 0.72, 0.95), vec3(0.25, 1.0, 0.45), swampMask);
            col += causticCol * caustic * (0.28 + swampMask * 0.35);

            // Specular Sunlight Glint
            vec3 H = normalize(normalize(uSunDir) + V);
            float spec = pow(max(dot(N, H), 0.0), 96.0);
            col += vec3(1.0, 0.92, 0.75) * spec * (0.35 + 0.8 * uDayFactor);

            // Ripple ring around player if wading
            float pd = length(vWorldPos.xz - uPlayerPos.xz);
            float ripple = sin(pd * 6.0 - uTime * 7.0) * exp(-pd * 0.45);
            col += vec3(0.55, 0.85, 1.0) * max(ripple, 0.0) * 0.28;

            gl_FragColor = vec4(col, mix(0.76, 0.92, fresnel));
          }
        `
      });
    },

    createVeilRiftMaterial(sharedUniforms, colorHex) {
      const c = new THREE.Color(colorHex || 0x38bdf8);
      return new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: sharedUniforms.uTime,
          uColor: { value: c }
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormalW;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vNormalW = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColor;
          varying vec2 vUv;
          varying vec3 vNormalW;
          varying vec3 vWorldPos;
          ${NOISE_GLSL}

          void main() {
            vec2 centered = vUv * 2.0 - 1.0;
            float r = length(centered);
            float ang = atan(centered.y, centered.x);
            float swirl = fbm2(vec2(r * 4.0 - uTime * 0.9, ang * 2.0 + uTime * 0.6));
            float ring = smoothstep(1.0, 0.15, r);
            float energy = smoothstep(0.25, 0.85, swirl) * ring;
            vec3 V = normalize(cameraPosition - vWorldPos);
            float rim = pow(1.0 - abs(dot(vNormalW, V)), 2.2);
            vec3 col = mix(uColor, vec3(0.85, 0.35, 1.0), swirl) * (1.25 + rim * 1.4);
            float alpha = clamp(energy * 0.9 + rim * 0.45, 0.0, 0.95) * smoothstep(1.0, 0.72, r);
            gl_FragColor = vec4(col, alpha);
          }
        `
      });
    },

    // Multi-Pass HDR Bloom + ACES Filmic Tone Mapping + Vignette + Chromatic Aberration
    createPostFX(renderer) {
      const fsGeo = new THREE.PlaneGeometry(2, 2);
      const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const fsScene = new THREE.Scene();

      const rtParams = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
      let sceneRT = new THREE.WebGLRenderTarget(1, 1, rtParams);
      let brightRT = new THREE.WebGLRenderTarget(1, 1, rtParams);
      let blurRT1 = new THREE.WebGLRenderTarget(1, 1, rtParams);
      let blurRT2 = new THREE.WebGLRenderTarget(1, 1, rtParams);

      const brightMat = new THREE.ShaderMaterial({
        uniforms: { tDiffuse: { value: null }, uThreshold: { value: 0.78 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.0,1.0); }`,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform float uThreshold;
          varying vec2 vUv;
          void main() {
            vec4 c = texture2D(tDiffuse, vUv);
            float lum = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
            float soft = clamp((lum - uThreshold) / 0.35, 0.0, 1.0);
            gl_FragColor = vec4(c.rgb * soft, 1.0);
          }
        `
      });

      const blurMat = new THREE.ShaderMaterial({
        uniforms: {
          tDiffuse: { value: null },
          uDir: { value: new THREE.Vector2(1, 0) },
          uTexel: { value: new THREE.Vector2(1 / 512, 1 / 512) }
        },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.0,1.0); }`,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform vec2 uDir;
          uniform vec2 uTexel;
          varying vec2 vUv;
          void main() {
            vec2 stepUv = uDir * uTexel * 2.2;
            vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
            sum += texture2D(tDiffuse, vUv + stepUv).rgb * 0.1945946;
            sum += texture2D(tDiffuse, vUv - stepUv).rgb * 0.1945946;
            sum += texture2D(tDiffuse, vUv + stepUv * 2.0).rgb * 0.1216216;
            sum += texture2D(tDiffuse, vUv - stepUv * 2.0).rgb * 0.1216216;
            sum += texture2D(tDiffuse, vUv + stepUv * 3.0).rgb * 0.054054;
            sum += texture2D(tDiffuse, vUv - stepUv * 3.0).rgb * 0.054054;
            gl_FragColor = vec4(sum, 1.0);
          }
        `
      });

      const compositeMat = new THREE.ShaderMaterial({
        uniforms: {
          tDiffuse: { value: null },
          tBloom: { value: null },
          uBloomStrength: { value: 0.65 },
          uChroma: { value: 0.0012 },
          uTime: { value: 0 },
          uVignette: { value: 0.36 },
          uEnableGrain: { value: 1.0 }
        },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.0,1.0); }`,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform sampler2D tBloom;
          uniform float uBloomStrength;
          uniform float uChroma;
          uniform float uTime;
          uniform float uVignette;
          uniform float uEnableGrain;
          varying vec2 vUv;

          vec3 acesFilmic(vec3 x) {
            float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
            return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
          }

          void main() {
            vec2 dir = vUv - 0.5;
            float dist = length(dir);
            vec2 off = dir * uChroma * (0.4 + dist * 1.8);
            float r = texture2D(tDiffuse, vUv + off).r;
            float g = texture2D(tDiffuse, vUv).g;
            float b = texture2D(tDiffuse, vUv - off).b;
            vec3 hdr = vec3(r, g, b) + texture2D(tBloom, vUv).rgb * uBloomStrength;

            vec3 mapped = acesFilmic(hdr * 1.12);
            // Subtle cinematic vignette
            mapped *= 1.0 - smoothstep(0.32, 0.92, dist) * uVignette;
            // Subtle film grain on Ultra
            float grain = (fract(sin(dot(vUv * (uTime + 1.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.025 * uEnableGrain;
            mapped = pow(max(mapped + grain, vec3(0.0)), vec3(1.0 / 1.05));
            gl_FragColor = vec4(mapped, 1.0);
          }
        `
      });

      const fsQuad = new THREE.Mesh(fsGeo, brightMat);
      fsScene.add(fsQuad);

      let quality = 'ultra';
      let width = 1, height = 1;

      return {
        chromaBoost: 0,
        setQuality(q) {
          quality = q;
          this.resize(width, height);
        },
        resize(w, h) {
          width = Math.max(1, w);
          height = Math.max(1, h);
          const dpr = quality === 'ultra' ? Math.min(window.devicePixelRatio || 1, 2)
            : quality === 'high' ? Math.min(window.devicePixelRatio || 1, 1.5)
            : quality === 'medium' ? 1.0 : 0.75;
          renderer.setPixelRatio(dpr);
          renderer.setSize(width, height, false);
          const rw = Math.max(1, Math.floor(width * dpr));
          const rh = Math.max(1, Math.floor(height * dpr));
          sceneRT.setSize(rw, rh);
          const bw = Math.max(1, Math.floor(rw * 0.35));
          const bh = Math.max(1, Math.floor(rh * 0.35));
          brightRT.setSize(bw, bh);
          blurRT1.setSize(bw, bh);
          blurRT2.setSize(bw, bh);
          blurMat.uniforms.uTexel.value.set(1 / bw, 1 / bh);
        },
        render(scene, camera, time) {
          this.chromaBoost = Math.max(0, this.chromaBoost - 0.0025);
          if (quality === 'low' || quality === 'medium') {
            renderer.setRenderTarget(null);
            renderer.render(scene, camera);
            return;
          }
          // 1. Render main scene to offscreen buffer
          renderer.setRenderTarget(sceneRT);
          renderer.clear();
          renderer.render(scene, camera);

          // 2. Extract HDR highlights
          fsQuad.material = brightMat;
          brightMat.uniforms.tDiffuse.value = sceneRT.texture;
          renderer.setRenderTarget(brightRT);
          renderer.render(fsScene, fsCam);

          // 3. Separable Gaussian Blur (2 iterations on Ultra, 1 on High)
          const passes = quality === 'ultra' ? 2 : 1;
          fsQuad.material = blurMat;
          let src = brightRT;
          for (let i = 0; i < passes; i++) {
            blurMat.uniforms.tDiffuse.value = src.texture;
            blurMat.uniforms.uDir.value.set(1, 0);
            renderer.setRenderTarget(blurRT1);
            renderer.render(fsScene, fsCam);

            blurMat.uniforms.tDiffuse.value = blurRT1.texture;
            blurMat.uniforms.uDir.value.set(0, 1);
            renderer.setRenderTarget(blurRT2);
            renderer.render(fsScene, fsCam);
            src = blurRT2;
          }

          // 4. Composite HDR + Bloom + ACES + Vignette + Grain to Screen
          fsQuad.material = compositeMat;
          compositeMat.uniforms.tDiffuse.value = sceneRT.texture;
          compositeMat.uniforms.tBloom.value = blurRT2.texture;
          compositeMat.uniforms.uBloomStrength.value = quality === 'ultra' ? 0.68 : 0.45;
          compositeMat.uniforms.uChroma.value = (quality === 'ultra' ? 0.0012 : 0.0005) + this.chromaBoost;
          compositeMat.uniforms.uTime.value = time;
          compositeMat.uniforms.uEnableGrain.value = quality === 'ultra' ? 1.0 : 0.0;
          renderer.setRenderTarget(null);
          renderer.render(fsScene, fsCam);
        }
      };
    }
  };
})(window.AETHER = window.AETHER || {});
