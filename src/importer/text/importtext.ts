import { FBXFile } from '../../model/fbxfile';
//import fs from 'fs';

export type ImportTextFileContext = {
	error?: string,
}

/**
 * Import a text file and create a FBX File.
 * @param file The file to import.
 * @param context An optional object. The error key will be populated in case of failure.
 * @returns The FBX file or null if it fails to load
 */
export async function importTextFile(file: string, context: ImportTextFileContext = {}): Promise<FBXFile | null> {
	//const t = await readFileAsText(file);
	//console.log('file text:', file);

	const tokenIterator = getNextToken(file);
	//console.info(tokenIterator.next().value);

	type Value = number | string;
	//type ValueStruct = { [key: string]: Value };
	type Property = {
		name: string,
		subProperties: Property[],
		values: Value[],
	};

	let parentProperty: Property | undefined = { name: '', subProperties: [], values: [] };
	let currentProperty: Property | undefined;
	const propertyStack: Property[] = [parentProperty];
	//let currentValue: Value = {};

	let value: string | null = null;
	for (const token of tokenIterator) {
		//console.log(token);
		switch (token) {
			case FbxToken.Comma:
				if (currentProperty && value !== null) {
					currentProperty.values.push(value);
					value = null;
				}
				break;
			case FbxToken.Eol:
				if (currentProperty && value !== null) {
					//console.info('eol', value);
					currentProperty.values.push(value);
					value = null;
				}
				break;
			case FbxToken.OpenCurlyBrace:
				if (parentProperty) {
					/*
					let property: Property = { name: value, subProperties: [], values: [] };
					currentProperty.subProperties.push(property);
					currentProperty = property;
					*/
					propertyStack.push(parentProperty);
					parentProperty = currentProperty;
					//console.info(property);
				}
				/*
				if (currentProperty) {
					currentProperty.values.push(value);
				}
				*/
				break;
			case FbxToken.CloseCurlyBrace:
				currentProperty = parentProperty;
				parentProperty = propertyStack.pop();
				//console.info('CloseCurlyBrace', 'p', parentProperty, 'c', currentProperty);
				break;
			case FbxToken.Colon:
				if (value !== null) {
					currentProperty = { name: value, subProperties: [], values: [] };
					parentProperty?.subProperties.push(currentProperty);
					value = null;
				}
				/*
				if (currentProperty) {
					currentProperty.name = value;
					value = '';
				}
				*/
				/*
				if (currentProperty) {
					let property: Property = { name: value, subProperties: [], values: [] };
					currentProperty.subProperties.push(property);
					currentProperty = property;
					propertyStack.push(currentProperty);
				}
				*/
				break;

			default:
				value = token;
				//console.info(value);
				break;
		}
	}

	const s = JSON.stringify(propertyStack);

	/*
	fs.writeFile('./propertyStack.json', s, err => {
		if (err) {
			console.error(err);
		} else {
			// file written successfully
		}
	});
	*/

	console.info(parentProperty, propertyStack.length);

	return null;
}

enum FbxToken {
	OpenCurlyBrace = 1,
	CloseCurlyBrace,
	Colon,
	Comma,
	Eol,
	/*
	Add,
	Subtract,
	Multiply,
	Divide,
	And,
	Or,
	Not,
	Equal,
	NotEqual,
	Less,
	LessEqual,
	Greater,
	GreaterEqual,
	LineComment,
	*/
	//EOF,
}

function* getNextChar(wgsl: string): Generator<string, null, unknown> {
	let offset = 0;
	const length = wgsl.length;

	for (const c of wgsl) {
		yield c;
	}
	return null;
}

class TokenIterator {
	#charIterator: Generator<string, null, unknown>
	#stack: string[] = [];


	constructor(source: string) {
		this.#charIterator = getNextChar(source);
	}

	[Symbol.iterator]() {

		return {
			next: (): IteratorResult<string, null> => {
				if (this.#stack.length > 0) {
					return { value: this.#stack.pop()!, done: false };
				}

				const next = this.#charIterator.next().value;
				if (next !== null) {
					return { value: next, done: false };
				} else {
					return { value: null, done: true };
				}
			}
		};
	};



	/**
	 * Peek the next character.
	 */
	peek(): string | null {
		const next = this.#charIterator.next().value;
		if (next !== null) {
			this.#stack.push(next);
		}
		return next;
	}

	/**
	 * Discard the next character
	 * Only discard the characters obtained with peek()
	 */
	discard() {
		if (this.#stack.length > 0) {
			--this.#stack.length;
		}
	}
}

function* getNextToken(source: string): Generator<FbxToken | string, void, unknown> {
	let offset = 0;
	const length = source.length;

	let forwardSlash = false;
	let lineComment = false;
	let blockComment = false;
	let instring = false;
	//let stringLiteral = false;
	let literal = false;
	let literalString = '';

	const charIterator = new TokenIterator(source);
	for (const char of charIterator) {
		//if (literal && (char == '(' || char == ')' || char == '<' || char == '>' || char == ':' || char == ';' || char == ',' || char == '\n' || char == '\r' || char == '/' || char == ' ' || char == '\t')) {
		if (char == '\n' || char == '\r') {
			lineComment = false;
		}

		if (lineComment) {
			continue;
		}

		if (instring && char != '"') {
			literalString += char;
			continue;
		}

		if (literal && (char == '{' || char == '}' || char == ':' || char == ';' || char == ',' || char == '\n' || char == '\r' || char == ' ' || char == '\t')) {
			// Terminate and emit the string
			yield literalString;
			literal = false;
			literalString = '';
		}

		switch (char) {
			case '"':
				if (literal) {
					yield literalString;
					literal = false;
					instring = false;
					literalString = '';
				} else {
					literal = true;
					instring = true;
					literalString = '';
				}
				break;
			case '{':
				yield FbxToken.OpenCurlyBrace;
				break;
			case '}':
				yield FbxToken.CloseCurlyBrace;
				break;
			case ',':
				yield FbxToken.Comma;
				break;
			case ':':
				yield FbxToken.Colon;
				break;
			/*
			case '+':
				yield FbxToken.Add;
				break;
			case '-':
				yield FbxToken.Subtract;
				break;
			case '*':
				yield FbxToken.Multiply;
				break;
			*/
			case ';':
				lineComment = true;
				break;
			/*
			case '/':
				if (charIterator.peek() == '/') {
					return;
				} else {
					yield FbxToken.Divide;
				}
				break;
			case '&':
				if (charIterator.peek() == '&') {
					charIterator.discard();
					yield FbxToken.And;
				}
				break;
			case '|':
				if (charIterator.peek() == '|') {
					charIterator.discard();
					yield FbxToken.Or;
				}
				break;
			case '!':
				if (charIterator.peek() == '=') {
					charIterator.discard();
					yield FbxToken.NotEqual;
				} else {
					yield FbxToken.Not;
				}
				break;
			case '=':
				if (charIterator.peek() == '=') {
					charIterator.discard();
					yield FbxToken.Equal;
				}
				break;
			case '<':
				if (charIterator.peek() == '=') {
					charIterator.discard();
					yield FbxToken.LessEqual;
				} else {
					yield FbxToken.Less;
				}
				break;
			case '>':
				if (charIterator.peek() == '=') {
					charIterator.discard();
					yield FbxToken.GreaterEqual;
				} else {
					yield FbxToken.Greater;
				}
				break;
			*/
			case ' ':
			case '\t':
				break;
			case '\r':
				if (charIterator.peek() == '\n') {
					charIterator.discard();
				}
				yield FbxToken.Eol;
			case '\n':
				yield FbxToken.Eol;
				break;
			default:
				literal = true;
				literalString += char;
				break;
		}
	}

	if (literalString != '') {
		yield literalString;
	}
}
