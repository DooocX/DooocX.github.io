'use strict';

// 用法：node tools/audio-peaks.js 输入.wav [输出.peaks.json] [--force]
// 按帧处理 PCM 和浮点 WAV。无需在浏览器下载或解码母带。
const fs = require('node:fs');
const path = require('node:path');
const WINDOWS = 2048;

function readHeader(fd) {
  const fileSize = fs.fstatSync(fd).size;
  const header = Buffer.alloc(40);
  function read(offset, length) {
    if (fs.readSync(fd, header, 0, length, offset) !== length) throw new Error('WAV 文件不完整');
  }
  read(0, 12);
  if (header.toString('ascii', 0, 4) !== 'RIFF' || header.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('仅支持 RIFF WAV 文件');
  }
  const limit = Math.min(fileSize, header.readUInt32LE(4) + 8);
  let format, data;
  for (let offset = 12; offset + 8 <= limit; ) {
    read(offset, 8);
    const name = header.toString('ascii', 0, 4);
    const size = header.readUInt32LE(4);
    offset += 8;
    if (offset + size > limit) throw new Error('WAV 数据块不完整');
    if (name === 'fmt ' && size >= 16) {
      read(offset, Math.min(40, size));
      const type = header.readUInt16LE(0);
      format = {
        type: type === 0xfffe && size >= 40 ? header.readUInt32LE(24) : type,
        channels: header.readUInt16LE(2),
        rate: header.readUInt32LE(4),
        stride: header.readUInt16LE(12),
        bits: header.readUInt16LE(14)
      };
    } else if (name === 'data') {
      data = { offset, size };
    }
    if (format && data) break;
    offset += size + (size % 2);
  }
  if (!format || !data?.size) throw new Error('缺少音频格式或采样数据');
  const { channels, rate, stride, bits, type } = format;
  if (!channels || !rate || !stride || stride !== channels * bits / 8 || data.size % stride) {
    throw new Error('WAV 声道、采样率或帧大小无效');
  }
  if (!(type === 1 && [8, 16, 24, 32].includes(bits)) && !(type === 3 && bits === 32)) {
    throw new Error('请使用 8/16/24/32 位整数 PCM 或 32 位浮点 WAV');
  }
  return { ...format, ...data };
}

function extract(fd) {
  const { rate, stride, type, bits, size, offset } = readHeader(fd);
  const frames = size / stride;
  const bins = new Uint8Array(Math.min(frames, WINDOWS));
  const bytes = bits / 8;
  const scale = 2 ** (bits - 1);
  const block = Buffer.alloc(Math.floor(262144 / stride) * stride);
  const sample = type === 3 ? i => block.readFloatLE(i)
    : bits === 8 ? i => (block[i] - 128) / 128
    : i => block.readIntLE(i, bytes) / scale;
  for (let n = 0; n < size; n += block.length) {
    const length = Math.min(block.length, size - n);
    if (fs.readSync(fd, block, 0, length, offset + n) !== length) throw new Error('采样读取中断');
    for (let i = 0; i < length; i += stride) {
      let peak = 0;
      for (let k = i; k < i + stride; k += bytes) peak = Math.max(peak, Math.abs(sample(k)));
      if (!Number.isFinite(peak)) throw new Error('浮点 WAV 包含无效采样');
      const index = Math.floor((n + i) * bins.length / size);
      bins[index] = Math.max(bins[index], Math.round(Math.min(1, peak) * 255));
    }
  }
  const peaks = Array.from({ length: WINDOWS }, (_, i) => bins[Math.floor(i * bins.length / WINDOWS)]);
  return { duration: frames / rate, peaks };
}

function main(args) {
  const force = args.includes('--force');
  const [input, output, extra] = args.filter(arg => arg !== '--force');
  if (!input || !/\.wav$/i.test(input) || extra) {
    throw new Error('用法：node tools/audio-peaks.js 输入.wav [输出.peaks.json] [--force]');
  }
  const dest = output || input.replace(/\.wav$/i, '.peaks.json');
  if (!/\.peaks\.json$/i.test(dest)) throw new Error('输出文件名需以 .peaks.json 结尾');
  const fd = fs.openSync(input, 'r');
  let data;
  try {
    data = extract(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, JSON.stringify(data), { flag: force ? 'w' : 'wx' });
  console.log('已生成 ' + dest + ' · ' + data.duration.toFixed(3) + ' 秒');
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.code === 'EEXIST' ? '峰值文件已存在，确认更新时加 --force' : error.message);
  process.exitCode = 1;
}
