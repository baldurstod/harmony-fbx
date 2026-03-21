import { BinaryReader } from 'harmony-binary-reader';
import { FBX_BINARY_MAGIC, FBX_DATA_LEN, FBX_DATA_TYPE_ARRAY_DOUBLE, FBX_DATA_TYPE_ARRAY_FLOAT, FBX_DATA_TYPE_ARRAY_INT_32, FBX_DATA_TYPE_ARRAY_INT_64, FBX_DATA_TYPE_ARRAY_INT_8, FBX_DATA_TYPE_DOUBLE, FBX_DATA_TYPE_FLOAT, FBX_DATA_TYPE_INT_16, FBX_DATA_TYPE_INT_32, FBX_DATA_TYPE_INT_64, FBX_DATA_TYPE_INT_8, FBX_DATA_TYPE_RAW, FBX_DATA_TYPE_STRING, FbxType } from '../../constants';
import { FBXFile } from '../../model/fbxfile';
import { FBXRecord } from '../../model/fbxrecord';
import { FBXRecordProperty } from '../../model/fbxrecordproperty';
import { createRawProperty, createStringProperty } from '../../utils/createfbxproperty';


const _TIME_ID = '1970-01-01 10:00:00:000';
const _FILE_ID = new Uint8Array([0x28, 0xb3, 0x2a, 0xeb, 0xb6, 0x24, 0xcc, 0xc2, 0xbf, 0xc8, 0xb0, 0x2a, 0xa9, 0x2b, 0xfc, 0xf1]);
const _FOOT_ID = new Uint8Array([0xfa, 0xbc, 0xab, 0x09, 0xd0, 0xc8, 0xd4, 0x66, 0xb1, 0x76, 0xfb, 0x83, 0x1c, 0xf7, 0x26, 0x7e]);

export function exportTextFile(fbxFile: FBXFile): string {
	let version = fbxFile.version;

	let doc: string[] = [];

	doc = doc.concat('; FBX 7.7.0 project file');
	doc = doc.concat('; ----------------------------------------------------');
	doc = doc.concat('');

	for (let child of fbxFile.childs) {
		doc = doc.concat(exportTextRecord({ tabs: 0 }, child, version));
	}

	return doc.join('\n');
}

type ExportContext = {
	tabs: number,
}

function newLine(tabs: number): string {
	let line = '';
	for (let i = 0; i < tabs; ++i) {
		line += '\t';
	}
	return line;
}

function exportTextRecord(context: ExportContext, fbxRecord: FBXRecord, version: number): string[] {
	let ret: string[] = [];

	let startLine = newLine(context.tabs);
	startLine += `${fbxRecord.name}:`;

	let first = true;
	for (const property of fbxRecord.properties) {

		//let line = newLine(context.tabs + 1);

		//line += `${property.name}: `;
		if (!first) {
			startLine += ',';
		}

		switch (property.type) {
			case FbxType.Int8:
			case FbxType.Int16:
			case FbxType.Int32:
			case FbxType.Int64:
			case FbxType.Float:
			case FbxType.Double:
				if (first) {
					startLine += ' ';
				}
				startLine += property.value;
				break;
			case FbxType.Int8Array:
			case FbxType.Int32Array:
			case FbxType.Int64Array:
			case FbxType.DoubleArray:
			case FbxType.FloatArray:
				if (property.value.length === 0) {
					// Remove empty arrays
					return [];
				}

				startLine += ` *${property.value.length} {`;
				ret.push(startLine);
				startLine = newLine(context.tabs + 1) + 'a: ';

				for (let i = 0, len = property.value.length; i < len; i++) {
					startLine += property.value[i];
					if (i < len - 1) {
						startLine += ',';
					}

					if (startLine.length > 2000) {
						ret.push(startLine);
						startLine = '';
					}
				}
				ret.push(startLine);

				startLine = newLine(context.tabs) + '}';
				break;
			case FbxType.String:
				startLine += ' ';
				if (typeof property.value === 'string') {
					startLine += `"${(property.value as string).replaceAll('\"', '\\\"')}"`;
				} else {
					startLine += `"${(property.value.className as string).replaceAll('\"', '\\\"')}::${(property.value.name as string).replaceAll('\"', '\\\"')}"`;
				}
				break;
			default:
				console.error(`unknown property type: ${property.type}`);
				startLine += 'error';
				break;
		}
		first = false;
	}

	const writeChilds = fbxRecord.childs.size || !fbxRecord.properties.size;
	if (writeChilds) {
		startLine += ' {';
	}

	ret.push(startLine);

	for (const child of fbxRecord.childs) {
		ret = ret.concat(exportTextRecord({ tabs: context.tabs + 1 }, child, version));

		//let line = newLine(context.tabs + 1);
	}

	if (writeChilds) {
		let endLine = newLine(context.tabs);
		endLine += '}';
		ret.push(endLine);
	}

	return ret;
}
