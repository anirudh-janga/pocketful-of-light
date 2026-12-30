const { writeFileSync } = require('node:fs');
const { join } = require('node:path');

const output = process.env.REVIEW_DIR;
exports.selected = new Set((process.env.REVIEW_IDS || '').split(',').filter(Boolean));

exports.save = (file, bytes) => {
  if (output) writeFileSync(join(output, file), bytes);
};

exports.screenshot = async (page, name) => {
  if (output) exports.save(name + '.png', await page.screenshot());
};
