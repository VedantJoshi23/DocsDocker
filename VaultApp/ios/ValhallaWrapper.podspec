# The route planner, the same version as on Android (see ../android/app/build.gradle). Its makers
# publish it for Swift packages only, so this says to CocoaPods where it is.
Pod::Spec.new do |s|
  s.name = 'ValhallaWrapper'
  s.version = '0.6.6'
  s.summary = 'Works out routes on the phone'
  s.homepage = 'https://github.com/Rallista/valhalla-mobile'
  s.license = 'MIT'
  s.author = 'Rallista'
  s.platform = :ios, '16.4'
  s.source = {
    :http => "https://github.com/Rallista/valhalla-mobile/releases/download/#{s.version}/valhalla-wrapper.xcframework.zip",
    :sha256 => 'b28e73f6d314fa7fea9f27f1ce8683867f3afec920411d35dddeb8419bbc5518',
  }
  # Its headers bring other versions of libraries that React Native has too. Vault needs none of
  # them: see RoutePlanner.mm.
  s.prepare_command = <<-SH
    set -e
    list=$(find . -name Info.plist -path '*valhalla-wrapper.xcframework/Info.plist')
    rm -rf "$(dirname "$list")"/*/Headers
    /usr/libexec/PlistBuddy -c 'Delete :AvailableLibraries:0:HeadersPath' \
      -c 'Delete :AvailableLibraries:1:HeadersPath' "$list"

    # The world's time zones, which the planner looks up. Android has them, an iPhone app has to
    # bring them. In the public domain.
    curl -fsSL -o zones.tar 'https://raw.githubusercontent.com/Rallista/valhalla-mobile/0.6.6/apple/Sources/Valhalla/SupportData/tzdata.tar'
    echo '0d28b24fbbe940be9e0522086358ba74a438e4d81d2da4a2d290db929b7a8649  zones.tar' | shasum -a 256 -c -
    mkdir -p tzdata
    tar -xf zones.tar -C tzdata ./version ./leapseconds ./africa ./antarctica ./asia ./australasia \
      ./backward ./etcetera ./europe ./northamerica ./southamerica
    rm zones.tar
  SH
  s.vendored_frameworks = 'valhalla-wrapper.xcframework'
  s.resources = 'tzdata'
  s.libraries = 'c++', 'z'
end
