const fs = require("fs");
const code = fs.readFileSync("src/app/index.tsx", "utf8");

const startCard = code.indexOf("function Card(");
const endCard = code.indexOf("function SectionTitle(");
const endSectionTitle = code.indexOf("function Button(");

const cardCode = code.substring(startCard, endCard);
const sectionTitleCode = code.substring(endCard, endSectionTitle);

const startField = code.indexOf("function Field(");
const endField = code.indexOf("function SetEntry(");
const fieldCode = code.substring(startField, endField);

const uiCode = "import { View, Text, TextInput, Pressable } from \"react-native\";\nimport { useThemeColors, useThemeStyles } from \"../hooks/useTheme\";\n\nexport " + cardCode + "\nexport " + sectionTitleCode + "\nexport " + fieldCode;

fs.writeFileSync("src/components/ui.tsx", uiCode);
console.log("Successfully extracted UI components");
