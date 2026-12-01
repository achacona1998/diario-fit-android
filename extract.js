const fs = require("fs");
const code = fs.readFileSync("src/app/index.tsx", "utf8");

const startIndex = code.indexOf("function createStyles(");
if (startIndex === -1) {
  console.log("Not found");
  process.exit(1);
}

let openBraces = 0;
let endIndex = -1;
let started = false;
for (let i = startIndex; i < code.length; i++) {
  if (code[i] === "{") {
    openBraces++;
    started = true;
  } else if (code[i] === "}") {
    openBraces--;
  }
  
  if (started && openBraces === 0) {
    endIndex = i + 1;
    break;
  }
}

if (endIndex !== -1) {
  const extracted = code.substring(startIndex, endIndex);
  const remaining = code.substring(0, startIndex) + code.substring(endIndex);
  
  const stylesCode = "import { StyleSheet, Platform } from \"react-native\";\nimport { LIGHT_COLORS } from \"../constants/theme\";\n\nexport " + extracted;

  fs.writeFileSync("src/utils/styles.ts", stylesCode);
  fs.writeFileSync("src/app/index.tsx", remaining);
  console.log("Successfully extracted createStyles");
}
