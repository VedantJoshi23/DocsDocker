#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

/// Works out routes from the road data inside the app, with no network. Not for the main thread.
@interface RoutePlanner : NSObject

/// `map` is the folder with routes.json and routes.tar.
- (instancetype)initWithMap:(NSURL *)map;

/// The planner's own answer, as JSON. `heading` is where the car is facing in degrees, or
/// negative if unknown. Otherwise nil, and `code` is "no_route" or "no_map".
- (nullable NSString *)routeFromLatitude:(double)fromLatitude
                               longitude:(double)fromLongitude
                                 heading:(double)heading
                              toLatitude:(double)toLatitude
                               longitude:(double)toLongitude
                                    code:(NSString *_Nullable *_Nonnull)code;

@end

NS_ASSUME_NONNULL_END
