'use client';

/**
 * Template fixed WebGL background (#webgl-bg) — port of initThree/
 * threeTheme/threePulse from docs/design/reference-template.html:
 * gold 8-point star lattice, wireframe dome, orbit rings, starfield
 * points and a centre glow, reacting to pointer + theme.
 */
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import * as THREE from 'three';

interface RegMat {
  mat: THREE.Material & { color: THREE.Color };
  dark: THREE.Color;
  light: THREE.Color;
}

/** Admin routes are calm surfaces (PRD): no animated background there. */
function isAdminPath(p: string | null): boolean {
  if (!p) return false;
  const s = p === '/en' || p.startsWith('/en/') ? p.slice(3) || '/' : p;
  return s === '/admin' || s.startsWith('/admin/');
}

export function WebglBg() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pulseRef = useRef<(() => void) | null>(null);
  const pausedRef = useRef(false);
  const pathname = usePathname();
  const firstPath = useRef(true);

  useEffect(() => {
    if (isAdminPath(pathname)) {
      pausedRef.current = true;
      if (canvasRef.current) canvasRef.current.style.display = 'none';
      return;
    }
    pausedRef.current = false;
    if (canvasRef.current) canvasRef.current.style.display = '';
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    pulseRef.current?.();
  }, [pathname]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (isAdminPath(window.location.pathname)) {
      pausedRef.current = true;
      canvas.style.display = 'none';
    }
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowEnd =
      (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) ||
      (typeof nav.hardwareConcurrency === 'number' &&
        nav.hardwareConcurrency <= 4);
    if (reduced || lowEnd) {
      canvas.style.display = 'none';
      return;
    }
    let disposed = false;
    let raf = 0;

    try {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setClearColor(0x000000, 0);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        55,
        window.innerWidth / window.innerHeight,
        0.1,
        120,
      );
      camera.position.set(0, 0, 16);
      const root = new THREE.Group();
      scene.add(root);

      const mats: RegMat[] = [];
      const reg = (
        mat: THREE.Material,
        dark: string,
        light: string,
      ): THREE.Material => {
        mats.push({
          mat: mat as THREE.Material & { color: THREE.Color },
          dark: new THREE.Color(dark),
          light: new THREE.Color(light),
        });
        return mat;
      };

      const starVec = (rO: number, rI: number) => {
        const p: THREE.Vector3[] = [];
        for (let i = 0; i < 16; i++) {
          const r = i % 2 ? rI : rO;
          const a = (Math.PI * i) / 8 - Math.PI / 2;
          p.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 0));
        }
        return p;
      };
      const starMat = reg(
        new THREE.LineBasicMaterial({
          color: 0xd4af37,
          transparent: true,
          opacity: 0.55,
        }),
        '#D4AF37',
        '#9A7518',
      ) as THREE.LineBasicMaterial;
      const star = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(starVec(5.4, 5.4 * 0.765)),
        starMat,
      );
      root.add(star);
      const sqGeo = (r: number) => {
        const p: THREE.Vector3[] = [];
        for (let i = 0; i < 4; i++) {
          const a = Math.PI / 4 + (i * Math.PI) / 2;
          p.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 0));
        }
        return new THREE.BufferGeometry().setFromPoints(p);
      };
      const sqMat = reg(
        new THREE.LineBasicMaterial({
          color: 0xf3d98b,
          transparent: true,
          opacity: 0.35,
        }),
        '#F3D98B',
        '#B8891F',
      ) as THREE.LineBasicMaterial;
      const sq1 = new THREE.LineLoop(sqGeo(5.4), sqMat);
      const sq2 = new THREE.LineLoop(sqGeo(5.4), sqMat);
      sq2.rotation.z = Math.PI / 4;
      root.add(sq1);
      root.add(sq2);
      const star2 = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(starVec(7.6, 7.6 * 0.765)),
        reg(
          new THREE.LineBasicMaterial({
            color: 0xd4af37,
            transparent: true,
            opacity: 0.16,
          }),
          '#D4AF37',
          '#9A7518',
        ) as THREE.LineBasicMaterial,
      );
      root.add(star2);
      const octa = new THREE.Mesh(
        new THREE.CircleGeometry(2.5, 8),
        reg(
          new THREE.MeshBasicMaterial({
            color: 0xd4af37,
            transparent: true,
            opacity: 0.07,
            side: THREE.DoubleSide,
          }),
          '#D4AF37',
          '#9A7518',
        ) as THREE.MeshBasicMaterial,
      );
      root.add(octa);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(
          10.5,
          18,
          10,
          0,
          Math.PI * 2,
          0,
          Math.PI / 2,
        ),
        reg(
          new THREE.MeshBasicMaterial({
            color: 0x1f6b4a,
            wireframe: true,
            transparent: true,
            opacity: 0.15,
          }),
          '#1F6B4A',
          '#2E7D5B',
        ) as THREE.MeshBasicMaterial,
      );
      dome.position.y = -4.4;
      root.add(dome);

      const tori: THREE.Mesh[] = [];
      (
        [
          [7.2, 0.9, 0.35],
          [8.1, 1.75, 0.25],
          [9, 2.4, 0.18],
        ] as const
      ).forEach(([radius, rx, opacity]) => {
        const m = reg(
          new THREE.MeshBasicMaterial({
            color: 0xf3d98b,
            transparent: true,
            opacity,
          }),
          '#F3D98B',
          '#B8891F',
        ) as THREE.MeshBasicMaterial;
        const t = new THREE.Mesh(
          new THREE.TorusGeometry(radius, 0.016, 6, 160),
          m,
        );
        t.rotation.x = rx;
        t.rotation.y = Math.random();
        root.add(t);
        tori.push(t);
      });

      const N = 1100;
      const pos = new Float32Array(N * 3);
      const base = new Float32Array(N * 3);
      const phase = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const r = 6 + Math.random() * 9;
        const a = Math.random() * Math.PI * 2;
        const y = (Math.random() - 0.42) * 14;
        base[i * 3] = Math.cos(a) * r;
        base[i * 3 + 1] = y;
        base[i * 3 + 2] = Math.sin(a) * r - 2;
        phase[i] = Math.random() * Math.PI * 2;
      }
      pos.set(base);
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const points = new THREE.Points(
        pGeo,
        reg(
          new THREE.PointsMaterial({
            color: 0xf3d98b,
            size: 0.07,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            sizeAttenuation: true,
          }),
          '#F3D98B',
          '#9A7518',
        ) as THREE.PointsMaterial,
      );
      root.add(points);

      const gc = document.createElement('canvas');
      gc.width = gc.height = 256;
      const gx = gc.getContext('2d')!;
      const grad = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
      grad.addColorStop(0, 'rgba(255,255,255,0.9)');
      grad.addColorStop(0.35, 'rgba(255,240,200,0.28)');
      grad.addColorStop(1, 'rgba(255,240,200,0)');
      gx.fillStyle = grad;
      gx.fillRect(0, 0, 256, 256);
      const glowMat = reg(
        new THREE.SpriteMaterial({
          map: new THREE.CanvasTexture(gc),
          color: 0xd4af37,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
        '#D4AF37',
        '#C9A23A',
      ) as THREE.SpriteMaterial;
      const glow = new THREE.Sprite(glowMat);
      glow.scale.set(13, 13, 1);
      root.add(glow);

      let mx = 0;
      let my = 0;
      let tx = 0;
      let ty = 0;
      const onPointer = (e: PointerEvent) => {
        tx = (e.clientX / window.innerWidth - 0.5) * 2;
        ty = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener('pointermove', onPointer, { passive: true });

      const applyTheme = () => {
        const theme =
          document.documentElement.getAttribute('data-theme') === 'light'
            ? 'light'
            : 'dark';
        mats.forEach((o) => {
          o.mat.color.copy(theme === 'dark' ? o.dark : o.light);
        });
        glowMat.opacity = theme === 'dark' ? 0.34 : 0.22;
      };
      applyTheme();
      const observer = new MutationObserver(applyTheme);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
      });

      // threePulse(): gentle rotation/zoom pulse on navigation.
      let pulseTarget = 0;
      let pulseCurrent = 0;
      let canvasOpacity = 1;
      pulseRef.current = () => {
        if (reduced) return;
        pulseTarget += 0.3927;
        camera.position.z = 15.2;
        canvasOpacity = 0.3;
        canvas.style.opacity = '0.3';
      };

      const clock = new THREE.Clock();
      const speed = reduced ? 0.12 : 1;
      const loop = () => {
        if (disposed) return;
        raf = requestAnimationFrame(loop);
        if (document.hidden || pausedRef.current) return;
        const t = clock.getElapsedTime();
        mx += (tx - mx) * 0.04;
        my += (ty - my) * 0.04;
        root.rotation.y = mx * 0.28;
        root.rotation.x = -my * 0.16;
        pulseCurrent += (pulseTarget - pulseCurrent) * 0.06;
        root.rotation.z = pulseCurrent;
        camera.position.z += (16 - camera.position.z) * 0.05;
        if (canvasOpacity < 1) {
          canvasOpacity = Math.min(1, canvasOpacity + 0.012);
          canvas.style.opacity = String(canvasOpacity);
        }
        star.rotation.z = t * 0.05 * speed;
        sq1.rotation.z = t * 0.05 * speed;
        sq2.rotation.z = Math.PI / 4 + t * 0.05 * speed;
        star2.rotation.z = -t * 0.03 * speed;
        octa.rotation.z = -t * 0.08 * speed;
        dome.rotation.y = t * 0.02 * speed;
        tori.forEach((tor, i) => {
          tor.rotation.z = t * (0.04 + i * 0.015) * speed;
        });
        points.rotation.y = t * 0.015 * speed;
        const arr = (
          pGeo.getAttribute('position') as THREE.BufferAttribute
        ).array as Float32Array;
        for (let i = 0; i < N; i++) {
          arr[i * 3 + 1] =
            base[i * 3 + 1] + Math.sin(t * 0.5 * speed + phase[i]) * 0.5;
        }
        pGeo.getAttribute('position')!.needsUpdate = true;
        renderer.render(scene, camera);
      };
      loop();

      const onResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };
      window.addEventListener('resize', onResize);

      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        observer.disconnect();
        window.removeEventListener('pointermove', onPointer);
        window.removeEventListener('resize', onResize);
        pulseRef.current = null;
        renderer.dispose();
      };
    } catch {
      canvas.style.display = 'none';
      return;
    }
  }, []);

  return <canvas ref={canvasRef} id="webgl-bg" aria-hidden="true" />;
}
