/** What a source is. Each `Source` subclass sets one member as its `kind`. */
export enum FileKindEnum {
	Text = 'text',
	Image = 'image',
	Binary = 'binary',
	Directory = 'directory'
}
