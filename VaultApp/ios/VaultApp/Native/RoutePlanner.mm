#import "RoutePlanner.h"

#include <string>

// The part of Valhalla's own headers that is used here. Without a client for it, the planner
// has no way to the network.
class ValhallaMobileHttpClient;
std::string route(const char *request, void *actor);
void *create_valhalla_actor(const char *config_path, ValhallaMobileHttpClient *http_client);
void delete_valhalla_actor(void *actor);
namespace date {
void set_install(const std::string &folder);
}

@implementation RoutePlanner {
  NSURL *_map;
  void *_actor;
}

- (instancetype)initWithMap:(NSURL *)map
{
  if (self = [super init]) {
    _map = map;
  }
  return self;
}

- (void)dealloc
{
  if (_actor) {
    delete_valhalla_actor(_actor);
  }
}

- (NSString *)routeFromLatitude:(double)fromLatitude
                      longitude:(double)fromLongitude
                        heading:(double)heading
                     toLatitude:(double)toLatitude
                      longitude:(double)toLongitude
                           code:(NSString **)code
{
  if (![self open]) {
    *code = @"no_map";
    return nil;
  }
  NSMutableDictionary *from = [@{@"lat" : @(fromLatitude), @"lon" : @(fromLongitude)} mutableCopy];
  if (heading >= 0) {
    from[@"heading"] = @((int)heading % 360);
  }
  NSDictionary *request = @{
    @"locations" : @[ from, @{@"lat" : @(toLatitude), @"lon" : @(toLongitude)} ],
    @"costing" : @"auto",
    @"units" : @"kilometers",
    @"language" : @"en-US",
  };
  NSData *json = [NSJSONSerialization dataWithJSONObject:request options:0 error:nil];
  std::string question((const char *)json.bytes, json.length);
  NSData *answer = nil;
  try {
    std::string text = route(question.c_str(), _actor);
    answer = [NSData dataWithBytes:text.data() length:text.size()];
  } catch (...) {
    // Its own words may hold the position, so they go nowhere.
  }
  // It answers a failure in JSON too, but then without a trip.
  id read = answer ? [NSJSONSerialization JSONObjectWithData:answer options:0 error:nil] : nil;
  if (![read isKindOfClass:NSDictionary.class] || !read[@"trip"]) {
    *code = @"no_route";
    return nil;
  }
  return [[NSString alloc] initWithData:answer encoding:NSUTF8StringEncoding];
}

/// The planner takes its settings from a file, which has to name the road data in full.
- (BOOL)open
{
  if (_actor) {
    return YES;
  }
  NSURL *roads = [_map URLByAppendingPathComponent:@"routes.tar"];
  NSData *data = [NSData dataWithContentsOfURL:[_map URLByAppendingPathComponent:@"routes.json"]];
  if (!data || ![roads checkResourceIsReachableAndReturnError:nil]) {
    return NO;
  }
  NSMutableDictionary *settings = [NSJSONSerialization JSONObjectWithData:data
                                                                  options:NSJSONReadingMutableContainers
                                                                    error:nil];
  NSURL *folder = [NSURL fileURLWithPath:NSTemporaryDirectory()];
  settings[@"mjolnir"][@"tile_extract"] = roads.path;
  settings[@"mjolnir"][@"tile_dir"] = [folder URLByAppendingPathComponent:@"no-tiles"].path;
  NSURL *file = [folder URLByAppendingPathComponent:@"routes.json"];
  NSData *written = [NSJSONSerialization dataWithJSONObject:settings options:0 error:nil];
  if (![written writeToURL:file atomically:YES]) {
    return NO;
  }
  // Put into the app by ValhallaWrapper.podspec.
  NSURL *zones = [[NSBundle bundleForClass:RoutePlanner.class].resourceURL URLByAppendingPathComponent:@"tzdata"];
  date::set_install(zones.path.UTF8String);
  try {
    _actor = create_valhalla_actor(file.fileSystemRepresentation, nullptr);
  } catch (...) {
    _actor = nullptr;
  }
  return _actor != nullptr;
}

@end
