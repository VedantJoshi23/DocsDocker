// Industry design system — Flutter theme for the Personal & Family Digital Vault.
// Square corners, hairline borders, no shadows, one steel accent.
// Fonts: Barlow Condensed (headings), Barlow (body), IBM Plex Mono (labels).

import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class VaultColors {
  static const bg = Color(0xFFF2F2F3);
  static const surface = Color(0xFFE9E9EA);
  static const text = Color(0xFF1D1F20);
  static const accent = Color(0xFF5980A6);

  static const accent100 = Color(0xFFEEF6FF);
  static const accent200 = Color(0xFFD6EBFF);
  static const accent300 = Color(0xFFB5D9FD);
  static const accent400 = Color(0xFF94BCE3);
  static const accent500 = Color(0xFF749DC4);
  static const accent600 = Color(0xFF597EA3);
  static const accent700 = Color(0xFF416180);
  static const accent800 = Color(0xFF2C455D);
  static const accent900 = Color(0xFF1D2D3D);

  static const neutral300 = Color(0xFFD4D4D7);
  static const neutral600 = Color(0xFF7A7A7D);

  /// 1px hairline used for every border and rule.
  static Color divider = text.withOpacity(0.16);
  static Color ink50 = text.withOpacity(0.50);
  static Color ink55 = text.withOpacity(0.55);
  static Color ink60 = text.withOpacity(0.60);

  /// Ink on the dark accent-900 headers.
  static const onDark = Color(0xFFF2F2F3);
}

class VaultSpace {
  static const screenX = 16.0;
  static const onboardX = 18.0;
  static const section = 16.0;
  static const gridGap = 10.0;
  static const tileGap = 8.0;
  static const minTarget = 44.0;
}

class VaultType {
  static TextStyle cond(double size, {Color? color, double height = 1.1}) =>
      GoogleFonts.barlowCondensed(
        fontSize: size,
        fontWeight: FontWeight.w600,
        height: height,
        letterSpacing: -0.01 * size,
        color: color ?? VaultColors.text,
      );

  static TextStyle body(double size,
          {Color? color, FontWeight weight = FontWeight.w400}) =>
      GoogleFonts.barlow(
        fontSize: size,
        fontWeight: weight,
        height: 1.45,
        color: color ?? VaultColors.text,
      );

  static TextStyle mono(double size,
          {Color? color, double tracking = 0.04, FontWeight weight = FontWeight.w400}) =>
      GoogleFonts.ibmPlexMono(
        fontSize: size,
        fontWeight: weight,
        height: 1.2,
        letterSpacing: tracking * size,
        color: color ?? VaultColors.text,
      );

  /// Uppercase section label: mono 10, tracking .14em, ink @50%.
  static TextStyle get eyebrow =>
      mono(10, color: VaultColors.ink50, tracking: 0.14, weight: FontWeight.w500);

  /// Bottom-nav label: mono 9.5, tracking .08em.
  static TextStyle navLabel(bool active) => mono(9.5,
      color: active ? VaultColors.accent800 : VaultColors.text.withOpacity(0.45),
      tracking: 0.08,
      weight: FontWeight.w500);
}

ThemeData vaultTheme() {
  const zero = RoundedRectangleBorder(borderRadius: BorderRadius.zero);
  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: VaultColors.bg,
    colorScheme: ColorScheme.fromSeed(
      seedColor: VaultColors.accent,
      primary: VaultColors.accent,
      surface: VaultColors.bg,
      onPrimary: VaultColors.bg,
      onSurface: VaultColors.text,
      brightness: Brightness.light,
    ),
    dividerColor: VaultColors.divider,
    dividerTheme: DividerThemeData(
        color: VaultColors.divider, thickness: 1, space: 1),
    textTheme: GoogleFonts.barlowTextTheme().apply(
      bodyColor: VaultColors.text,
      displayColor: VaultColors.text,
    ),
    cardTheme: const CardThemeData(
      elevation: 0,
      color: Colors.transparent,
      shape: zero,
      margin: EdgeInsets.zero,
    ),
    // Primary button: the one solid object on the board.
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: VaultColors.accent,
        foregroundColor: VaultColors.bg,
        elevation: 0,
        shape: zero,
        minimumSize: const Size(0, VaultSpace.minTarget),
        textStyle: VaultType.mono(15, tracking: 0.06, weight: FontWeight.w500),
      ).copyWith(
        overlayColor: WidgetStateProperty.all(VaultColors.accent900.withOpacity(0.18)),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: VaultColors.accent800,
        side: BorderSide(color: VaultColors.divider),
        shape: zero,
        minimumSize: const Size(0, VaultSpace.minTarget),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: VaultColors.accent700,
        shape: zero,
        minimumSize: const Size(0, VaultSpace.minTarget),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: false,
      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.zero,
        borderSide: BorderSide(color: VaultColors.divider),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.zero,
        borderSide: BorderSide(color: VaultColors.divider),
      ),
      focusedBorder: const OutlineInputBorder(
        borderRadius: BorderRadius.zero,
        borderSide: BorderSide(color: VaultColors.accent, width: 2),
      ),
      hintStyle: VaultType.body(16, color: VaultColors.ink50),
    ),
    splashFactory: InkRipple.splashFactory,
    highlightColor: VaultColors.accent200,
    hoverColor: VaultColors.accent100,
  );
}

/// The recurring wireframe container: hairline border, transparent fill,
/// square, with four "+" registration marks straddling the corners.
class BlueprintBox extends StatelessWidget {
  const BlueprintBox({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(14),
    this.fill,
  });

  final Widget child;
  final EdgeInsets padding;
  final Color? fill;

  @override
  Widget build(BuildContext context) {
    Widget mark(Alignment a) => Align(
          alignment: a,
          child: Transform.translate(
            offset: Offset(a.x * 4, a.y * 4),
            child: Text('+',
                style: VaultType.mono(10, color: VaultColors.accent)),
          ),
        );
    return Stack(children: [
      Container(
        width: double.infinity,
        padding: padding,
        decoration: BoxDecoration(
          color: fill ?? Colors.transparent,
          border: Border.all(color: VaultColors.divider, width: 1),
        ),
        child: child,
      ),
      Positioned.fill(
        child: IgnorePointer(
          child: Stack(children: [
            mark(Alignment.topLeft),
            mark(Alignment.topRight),
            mark(Alignment.bottomLeft),
            mark(Alignment.bottomRight),
          ]),
        ),
      ),
    ]);
  }
}

/// Positional number badge. Hidden unless number access is visible.
class NumberBadge extends StatelessWidget {
  const NumberBadge(this.n, {super.key, this.visible = true});
  final Object n;
  final bool visible;

  @override
  Widget build(BuildContext context) {
    if (!visible) return const SizedBox.shrink();
    return Container(
      constraints: const BoxConstraints(minWidth: 20, minHeight: 20),
      alignment: Alignment.center,
      padding: const EdgeInsets.symmetric(horizontal: 4),
      color: VaultColors.accent,
      child: Text('$n',
          style: VaultType.mono(11,
              color: VaultColors.bg, weight: FontWeight.w500)),
    );
  }
}

/// Key/value row with a hairline rule — used in record and info lists.
class SpecRow extends StatelessWidget {
  const SpecRow(this.label, this.value, {super.key, this.last = false});
  final String label;
  final String value;
  final bool last;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 9),
      decoration: BoxDecoration(
        border: last
            ? null
            : Border(bottom: BorderSide(color: VaultColors.divider)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
              child: Text(label,
                  style: VaultType.body(13.5, color: VaultColors.ink60))),
          const SizedBox(width: 12),
          Text(value, style: VaultType.mono(12.5)),
        ],
      ),
    );
  }
}
