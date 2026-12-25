#import <UIKit/UIKit.h>
#import <objc/runtime.h>

/// React Native 0.89 writes the first letter typed into an empty field over itself, because its
/// own copy lacks a hidden mark. A second letter that is typed at that moment gets lost, and a
/// right password or backup word is then refused. This leaves a field alone while it is typed
/// in, if nothing a person can see would change.
static BOOL looksTheSame(NSAttributedString *a, NSAttributedString *b)
{
  if (a.length == 0 || ![a.string isEqualToString:b.string]) {
    return NO;
  }
  for (NSAttributedStringKey key in @[ NSFontAttributeName, NSForegroundColorAttributeName ]) {
    NSRange inA, inB;
    NSRange all = NSMakeRange(0, a.length);
    id ofA = [a attribute:key atIndex:0 longestEffectiveRange:&inA inRange:all];
    id ofB = [b attribute:key atIndex:0 longestEffectiveRange:&inB inRange:all];
    if (!NSEqualRanges(inA, all) || !NSEqualRanges(inB, all) || ![ofA isEqual:ofB]) {
      return NO;
    }
  }
  return YES;
}

__attribute__((constructor)) static void keepTyping(void)
{
  SEL name = @selector(setAttributedText:);
  // A field of one line, and one of several, such as the one for the 12 words.
  for (NSString *field in @[ @"RCTUITextField", @"RCTUITextView" ]) {
    Class class = NSClassFromString(field);
    Method method = class_getInstanceMethod(class, name);
    if (!method) {
      continue;
    }
    void (*write)(id, SEL, NSAttributedString *) = (void *)method_getImplementation(method);
    IMP careful = imp_implementationWithBlock(^(UITextField *self, NSAttributedString *text) {
      if (!self.isFirstResponder || !looksTheSame(self.attributedText, text)) {
        write(self, name, text);
      }
    });
    // Adds it to this class only, should the method be an inherited one.
    class_replaceMethod(class, name, careful, method_getTypeEncoding(method));
  }
}
