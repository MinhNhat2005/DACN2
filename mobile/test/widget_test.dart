import 'package:flutter_test/flutter_test.dart';

import 'package:ai_smart_attendance/main.dart';

void main() {
  testWidgets('Smart Attendance app can be created',
      (WidgetTester tester) async {
    await tester.pumpWidget(const SmartAttendanceApp());

    expect(find.byType(SmartAttendanceApp), findsOneWidget);
  });
}