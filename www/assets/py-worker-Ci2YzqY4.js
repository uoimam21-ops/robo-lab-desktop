(function(){"use strict";var q=`# «روبو ROS»: a small ROS 2 (rclpy) that runs in the browser (Robo Python / the lessons), 4 Dec 2026.
# Same names as ROS 2 Jazzy: rclpy (Node, QoS, executors, callback groups, timers, services, actions, Time/Duration,
# serialization), std_msgs / sensor_msgs / geometry_msgs / turtlesim / example_interfaces messages, tf2_ros and rosbag2_py.
# Time is simulated: nothing really waits. A message takes about what we measured on ROS 2 Jazzy (book Part 10, ch. 1),
# a callback that sleeps keeps its thread busy, pure-Python busy loops hold the GIL, nodes in another «process» run on
# their own, and turtlesim draws on the turtle canvas. The numbers are close to the real ones, not the same.
import sys, types, math, heapq, random, itertools, json, os, pickle, time as _time, builtins

_REAL = dict(time=_time.time, perf_counter=_time.perf_counter, monotonic=_time.monotonic, sleep=_time.sleep, time_ns=_time.time_ns,
             perf_counter_ns=_time.perf_counter_ns, monotonic_ns=_time.monotonic_ns)
EPOCH = 1796400000.0
DISCOVERY = 0.3          # a new publisher and subscriber need this long to find each other (s)
MAX_SPIN = 60.0          # rclpy.spin() stops after this much simulated time

def _disc(a, b): return 0.001 if a._proc == b._proc else DISCOVERY
def _lat(size, same):    # message latency (s), from the measurements: 0.5 ms + copying
    mb = size / 1e6
    base = (0.50 + 0.6 * mb) if same else (0.60 + 1.0 * mb + 4.0 * max(0.0, mb - 0.5))   # big messages between programs get expensive
    return base * (1 + abs(K.rng.gauss(0, 0.25))) / 1000

# ---------------------------------------------------------------- the kernel: one simulated clock for everything
class _Kernel:
    def reset(self):
        self.t = 0.0; self.local = 0.0; self.cpu = 0.0; self.in_cb = None; self.ev = []; self.seq = itertools.count()
        self.rng = random.Random(1); self.nodes = []; self.pubs = []; self.subs = []; self.srvs = []; self.clis = []
        self.procs = {"main": _Proc("main", 0)}; self.cur_proc = "main"; self.auto = {}; self.inited = False; self.warned = set()
        self.loss = 0.0; self.turtles = {}; self.tracks = {}; self.draw = True; self.pace = None; self.sim = False
    def now(self): return self.t + self.local
    def at(self, when, fn): heapq.heappush(self.ev, (when, next(self.seq), fn))
    def advance(self, to):                      # move global time to \`to\`, running what happens on the way
        while self.ev and self.ev[0][0] <= to:
            when, _, fn = heapq.heappop(self.ev)
            if self.pace and when > self.t: self.pace(when)       # Robo Sim: keep in step with the wall clock
            if when > self.t: self.t = when
            fn()
        if self.pace and to > self.t: self.pace(to)
        if to > self.t: self.t = to
    def sleep(self, s):
        s = max(0.0, float(s))
        if self.in_cb is not None: self.local += s           # a callback that waits: its thread is busy, the rest goes on
        else: self.advance(self.t + s)
    def tick(self):                              # every clock read inside a busy loop costs 1 µs of CPU (and holds the GIL)
        if self.in_cb is not None: self.local += 1e-6; self.cpu += 1e-6
        else: self.advance(self.t + 1e-6)
K = _Kernel()

class _Proc:
    def __init__(self, name, domain): self.name = name; self.domain = domain; self.alive = True

def _time_time(): K.tick(); return EPOCH + K.now()
def _perf(): K.tick(); return K.now()
def _patch():
    _time.time = _time_time; _time.perf_counter = _perf; _time.monotonic = _perf; _time.sleep = K.sleep
    _time.time_ns = lambda: int(_time_time() * 1e9); _time.perf_counter_ns = lambda: int(_perf() * 1e9); _time.monotonic_ns = _time.perf_counter_ns
def _unpatch():
    for k, v in _REAL.items(): setattr(_time, k, v)

# ---------------------------------------------------------------- messages
class _Msg:
    _f = {}
    def __init__(self, **kw):
        for k, v in self._f.items(): setattr(self, k, v() if callable(v) else v)
        for k, v in kw.items(): setattr(self, k, v)
    def __repr__(self): return self.__class__.__module__.replace(".", "/") .replace("/msg", ".msg") + "." + self.__class__.__name__ + "(" + ", ".join(f"{k}={getattr(self, k)!r}" for k in self._f) + ")"
    def __eq__(self, o): return type(o) is type(self) and all(getattr(self, k) == getattr(o, k) for k in self._f)
    def _size(self):
        n = 0
        for k in self._f:
            v = getattr(self, k)
            n += len(v) if isinstance(v, (bytes, bytearray, list, str)) else v._size() if isinstance(v, _Msg) else 8
        return n
def _msg(_m, _n, **fields):
    c = type(_n, (_Msg,), {"_f": fields, "__module__": _m}); return c

def _mod(name):
    m = sys.modules.get(name)
    if m is None or not getattr(m, "_robo", False):
        m = types.ModuleType(name); m._robo = True; sys.modules[name] = m
        if "." in name:
            parent, child = name.rsplit(".", 1); setattr(_mod(parent), child, m)
    return m

TimeMsg = _msg("builtin_interfaces.msg", "Time", sec=0, nanosec=0)
DurationMsg = _msg("builtin_interfaces.msg", "Duration", sec=0, nanosec=0)
Header = _msg("std_msgs.msg", "Header", stamp=TimeMsg, frame_id="")
Vector3 = _msg("geometry_msgs.msg", "Vector3", x=0.0, y=0.0, z=0.0)
Point = _msg("geometry_msgs.msg", "Point", x=0.0, y=0.0, z=0.0)
Quaternion = _msg("geometry_msgs.msg", "Quaternion", x=0.0, y=0.0, z=0.0, w=1.0)
Twist = _msg("geometry_msgs.msg", "Twist", linear=Vector3, angular=Vector3)
Transform = _msg("geometry_msgs.msg", "Transform", translation=Vector3, rotation=Quaternion)
TransformStamped = _msg("geometry_msgs.msg", "TransformStamped", header=Header, child_frame_id="", transform=Transform)
PointStamped = _msg("geometry_msgs.msg", "PointStamped", header=Header, point=Point)
Pose = _msg("geometry_msgs.msg", "Pose", position=Point, orientation=Quaternion)
PoseStamped = _msg("geometry_msgs.msg", "PoseStamped", header=Header, pose=Pose)
Color = _msg("turtlesim.msg", "Color", r=0, g=0, b=0)
TPose = _msg("turtlesim.msg", "Pose", x=0.0, y=0.0, theta=0.0, linear_velocity=0.0, angular_velocity=0.0)
Image = _msg("sensor_msgs.msg", "Image", header=Header, height=0, width=0, encoding="", is_bigendian=0, step=0, data=b"")
Temperature = _msg("sensor_msgs.msg", "Temperature", header=Header, temperature=0.0, variance=0.0)
Range = _msg("sensor_msgs.msg", "Range", header=Header, radiation_type=0, field_of_view=0.0, min_range=0.0, max_range=0.0, range=0.0)
TFMessage = _msg("tf2_msgs.msg", "TFMessage", transforms=list)
# robotics messages (Robo Sim, 4 Dec 2026)
PoseWithCovariance = _msg("geometry_msgs.msg", "PoseWithCovariance", pose=Pose, covariance=lambda: [0.0] * 36)
TwistWithCovariance = _msg("geometry_msgs.msg", "TwistWithCovariance", twist=Twist, covariance=lambda: [0.0] * 36)
TwistStamped = _msg("geometry_msgs.msg", "TwistStamped", header=Header, twist=Twist)
Pose2D = _msg("geometry_msgs.msg", "Pose2D", x=0.0, y=0.0, theta=0.0)
Odometry = _msg("nav_msgs.msg", "Odometry", header=Header, child_frame_id="", pose=PoseWithCovariance, twist=TwistWithCovariance)
Path = _msg("nav_msgs.msg", "Path", header=Header, poses=list)
MapMetaData = _msg("nav_msgs.msg", "MapMetaData", map_load_time=TimeMsg, resolution=0.05, width=0, height=0, origin=Pose)
OccupancyGrid = _msg("nav_msgs.msg", "OccupancyGrid", header=Header, info=MapMetaData, data=list)
LaserScan = _msg("sensor_msgs.msg", "LaserScan", header=Header, angle_min=0.0, angle_max=0.0, angle_increment=0.0, time_increment=0.0, scan_time=0.0, range_min=0.0, range_max=0.0, ranges=list, intensities=list)
Imu = _msg("sensor_msgs.msg", "Imu", header=Header, orientation=Quaternion, orientation_covariance=lambda: [0.0] * 9, angular_velocity=Vector3, angular_velocity_covariance=lambda: [0.0] * 9, linear_acceleration=Vector3, linear_acceleration_covariance=lambda: [0.0] * 9)
JointState = _msg("sensor_msgs.msg", "JointState", header=Header, name=list, position=list, velocity=list, effort=list)
BatteryState = _msg("sensor_msgs.msg", "BatteryState", header=Header, voltage=0.0, percentage=1.0)
ColorRGBA = _msg("std_msgs.msg", "ColorRGBA", r=0.0, g=0.0, b=0.0, a=1.0)
Marker = _msg("visualization_msgs.msg", "Marker", header=Header, ns="", id=0, type=0, action=0, pose=Pose, scale=Vector3, color=ColorRGBA, lifetime=DurationMsg, points=list, text="")
for _k, _v in dict(ARROW=0, CUBE=1, SPHERE=2, CYLINDER=3, LINE_STRIP=4, LINE_LIST=5, POINTS=8, TEXT_VIEW_FACING=9, ADD=0, DELETE=2, DELETEALL=3).items(): setattr(Marker, _k, _v)
MarkerArray = _msg("visualization_msgs.msg", "MarkerArray", markers=list)
ClockMsg = _msg("rosgraph_msgs.msg", "Clock", clock=TimeMsg)
STD = {n: _msg("std_msgs.msg", n, data=d) for n, d in (("Float64", 0.0), ("Float32", 0.0), ("Int32", 0), ("Int64", 0), ("Bool", False), ("String", ""), ("UInt8", 0), ("Empty", None))}
STD["Empty"] = _msg("std_msgs.msg", "Empty")
STD["UInt8MultiArray"] = _msg("std_msgs.msg", "UInt8MultiArray", data=list)

def _srv(mod, name, req, resp):
    c = type(name, (), {"__module__": mod}); c.Request = _msg(mod, name + "_Request", **req); c.Response = _msg(mod, name + "_Response", **resp); return c
def _action(mod, name, goal, result, feedback):
    c = type(name, (), {"__module__": mod}); c.Goal = _msg(mod, name + "_Goal", **goal); c.Result = _msg(mod, name + "_Result", **result); c.Feedback = _msg(mod, name + "_Feedback", **feedback); return c
TeleportAbsolute = _srv("turtlesim.srv", "TeleportAbsolute", dict(x=0.0, y=0.0, theta=0.0), {})
TeleportRelative = _srv("turtlesim.srv", "TeleportRelative", dict(linear=0.0, angular=0.0), {})
SetPen = _srv("turtlesim.srv", "SetPen", dict(r=0, g=0, b=0, width=3, off=0), {})
Spawn = _srv("turtlesim.srv", "Spawn", dict(x=0.0, y=0.0, theta=0.0, name=""), dict(name=""))
Kill = _srv("turtlesim.srv", "Kill", dict(name=""), {})
EmptySrv = _srv("std_srvs.srv", "Empty", {}, {})
Trigger = _srv("std_srvs.srv", "Trigger", {}, dict(success=False, message=""))
SetBool = _srv("std_srvs.srv", "SetBool", dict(data=False), dict(success=False, message=""))
AddTwoInts = _srv("example_interfaces.srv", "AddTwoInts", dict(a=0, b=0), dict(sum=0))
RotateAbsolute = _action("turtlesim.action", "RotateAbsolute", dict(theta=0.0), dict(delta=0.0), dict(remaining=0.0))
Fibonacci = _action("example_interfaces.action", "Fibonacci", dict(order=0), dict(sequence=list), dict(sequence=list))

# ---------------------------------------------------------------- time
class Duration:
    def __init__(self, *, seconds=0, nanoseconds=0): self.nanoseconds = int(seconds * 1e9) + int(nanoseconds)
    def __repr__(self): return f"Duration(nanoseconds={self.nanoseconds})"
    def to_msg(self): return DurationMsg(sec=self.nanoseconds // 10**9, nanosec=self.nanoseconds % 10**9)
    def __lt__(self, o): return self.nanoseconds < o.nanoseconds
class Time:
    def __init__(self, *, seconds=0, nanoseconds=0, clock_type=None): self.nanoseconds = int(seconds * 1e9) + int(nanoseconds)
    def __repr__(self): return f"Time(nanoseconds={self.nanoseconds})"
    def to_msg(self): return TimeMsg(sec=self.nanoseconds // 10**9, nanosec=self.nanoseconds % 10**9)
    @classmethod
    def from_msg(cls, m, clock_type=None): return cls(nanoseconds=m.sec * 10**9 + m.nanosec)
    def seconds_nanoseconds(self): return self.nanoseconds // 10**9, self.nanoseconds % 10**9
    def __sub__(self, o): return Duration(nanoseconds=self.nanoseconds - o.nanoseconds) if isinstance(o, Time) else Time(nanoseconds=self.nanoseconds - o.nanoseconds)
    def __add__(self, d): return Time(nanoseconds=self.nanoseconds + d.nanoseconds)
    def __lt__(self, o): return self.nanoseconds < o.nanoseconds
    def __le__(self, o): return self.nanoseconds <= o.nanoseconds
    def __eq__(self, o): return isinstance(o, Time) and self.nanoseconds == o.nanoseconds
class Clock:
    def now(self): return Time(nanoseconds=int((EPOCH + K.now()) * 1e9))
def _stamp(m): return m.sec + m.nanosec / 1e9 - EPOCH if m.sec > EPOCH / 2 else m.sec + m.nanosec / 1e9

# ---------------------------------------------------------------- QoS
class _E:
    def __init__(self, name, v): self.name = name; self.value = v
    def __repr__(self): return self.name
    def __eq__(self, o): return isinstance(o, _E) and o.name == self.name
    def __hash__(self): return hash(self.name)
class ReliabilityPolicy: RELIABLE = _E("RELIABLE", 1); BEST_EFFORT = _E("BEST_EFFORT", 2); SYSTEM_DEFAULT = _E("RELIABLE", 1)
class DurabilityPolicy: VOLATILE = _E("VOLATILE", 2); TRANSIENT_LOCAL = _E("TRANSIENT_LOCAL", 1); SYSTEM_DEFAULT = _E("VOLATILE", 2)
class HistoryPolicy: KEEP_LAST = _E("KEEP_LAST", 1); KEEP_ALL = _E("KEEP_ALL", 2); SYSTEM_DEFAULT = _E("KEEP_LAST", 1)
class QoSProfile:
    def __init__(self, *, depth=10, history=HistoryPolicy.KEEP_LAST, reliability=ReliabilityPolicy.RELIABLE, durability=DurabilityPolicy.VOLATILE, **kw):
        self.depth = depth; self.history = history; self.reliability = reliability; self.durability = durability
    def __repr__(self): return f"QoSProfile(depth={self.depth}, reliability={self.reliability.name}, durability={self.durability.name})"
qos_profile_sensor_data = QoSProfile(depth=5, reliability=ReliabilityPolicy.BEST_EFFORT)
qos_profile_system_default = QoSProfile(depth=10)
def _qos(q): return QoSProfile(depth=q) if isinstance(q, int) else q

# ---------------------------------------------------------------- callback groups, futures
class MutuallyExclusiveCallbackGroup:
    def __init__(self): self.busy = 0.0; self.reentrant = False
class ReentrantCallbackGroup(MutuallyExclusiveCallbackGroup):
    def __init__(self): super().__init__(); self.reentrant = True
class Future:
    def __init__(self): self._done = False; self._r = None; self._cbs = []; self._exec = None
    def done(self): return self._done
    def result(self): return self._r
    def set_result(self, r):
        self._r = r; self._done = True
        for c in self._cbs: c(self)
    def add_done_callback(self, c):
        if self._done: c(self)
        else: self._cbs.append(c)
    def cancelled(self): return False

# ---------------------------------------------------------------- entities
class _Entity:
    def __init__(self, node, group): self.node = node; self.group = group or node._default_group; self.alive = True
    def destroy(self): self.alive = False

class Publisher(_Entity):
    def __init__(self, node, mtype, topic, qos):
        super().__init__(node, None); self.mtype = mtype; self.topic = node._name_topic(topic); self.qos = _qos(qos); self.created = K.now(); self.kept = []
        K.pubs.append(self); [self._match(s) for s in K.subs]
    def _match(self, s):
        if not (s.alive and s.topic == self.topic and s.node._dom() == self.node._dom()): return
        if self.qos.reliability.name == "BEST_EFFORT" and s.qos.reliability.name == "RELIABLE":
            for who, txt in ((s.node, f"New publisher discovered on topic '{self.topic}', offering incompatible QoS. No messages will be received from it. Last incompatible policy: RELIABILITY"),
                             (self.node, f"New subscription discovered on topic '{self.topic}', requesting incompatible QoS. No messages will be sent to it. Last incompatible policy: RELIABILITY")):
                key = (id(who), id(self), id(s))
                if key not in K.warned: K.warned.add(key); who.get_logger().warn(txt)
            return
        t = max(self.created, s.created) + _disc(self.node, s.node)
        if s.qos.durability.name == "TRANSIENT_LOCAL" and self.qos.durability.name == "TRANSIENT_LOCAL":
            for m, sz in list(self.kept): K.at(t + _lat(sz, False), (lambda s=s, m=m: s._arrive(m)))
    def get_subscription_count(self): return len([s for s in K.subs if s.alive and s.topic == self.topic and s.node._dom() == self.node._dom() and K.now() >= max(self.created, s.created) + DISCOVERY])
    def publish(self, msg):
        if not (self.alive and self.node._alive()): return
        now = K.now(); sz = msg._size() if isinstance(msg, _Msg) else 100; m = pickle.loads(pickle.dumps(msg))
        if self.qos.durability.name == "TRANSIENT_LOCAL": self.kept = (self.kept + [(m, sz)])[-max(1, self.qos.depth):]
        for s in K.subs:
            if not (s.alive and s.node._alive() and s.topic == self.topic and s.node._dom() == self.node._dom()): continue
            if self.qos.reliability.name == "BEST_EFFORT" and s.qos.reliability.name == "RELIABLE": continue
            if now < max(self.created, s.created) + _disc(self.node, s.node): continue           # not discovered yet: the message is lost for it
            same = s.node._proc == self.node._proc
            if not same and K.loss and self.qos.reliability.name == "BEST_EFFORT" and s.qos.reliability.name == "BEST_EFFORT" and K.rng.random() < K.loss: continue
            extra = 0.0
            if not same and K.loss and self.qos.reliability.name == "RELIABLE":
                while K.rng.random() < K.loss: extra += 0.01                       # resent after a NACK
            K.at(now + _lat(sz, same) + extra, (lambda s=s, m=m: s._arrive(pickle.loads(pickle.dumps(m)))))

class Subscription(_Entity):
    def __init__(self, node, mtype, topic, cb, qos, group):
        super().__init__(node, group); self.mtype = mtype; self.topic = node._name_topic(topic); self.cb = cb; self.qos = _qos(qos); self.q = []; self.created = K.now()
        K.subs.append(self); [p._match(self) for p in K.pubs if p.alive]
    def _arrive(self, m):
        if not self.alive: return
        self.q.append(m)
        if self.qos.history.name == "KEEP_LAST" and len(self.q) > max(1, self.qos.depth): self.q.pop(0)
        _wake(self.node)
    def ready(self, t): return bool(self.q)
    def run(self): self.cb(self.q.pop(0))

class Timer(_Entity):
    def __init__(self, node, period, cb, group):
        super().__init__(node, group); self.period = float(period); self.cb = cb; self.due = K.now() + self.period; self.canceled = False; self.last = None
        K.at(self.due, lambda: _wake(node))
    def ready(self, t): return not self.canceled and t >= self.due - 1e-12
    def run(self):
        s = K.now(); self.last = s; self.due += self.period
        while self.due <= s: self.due += self.period
        K.at(self.due, lambda: _wake(self.node)); self.cb()
    def cancel(self): self.canceled = True
    def reset(self): self.canceled = False; self.due = K.now() + self.period; K.at(self.due, lambda: _wake(self.node))
    def is_canceled(self): return self.canceled
    def time_until_next_call(self): return int(max(0, self.due - K.now()) * 1e9)
    @property
    def timer_period_ns(self): return int(self.period * 1e9)

class Service(_Entity):
    def __init__(self, node, stype, name, cb, group):
        super().__init__(node, group); self.stype = stype; self.name = node._name_topic(name); self.cb = cb; self.q = []; K.srvs.append(self)
    def ready(self, t): return bool(self.q)
    def run(self):
        req, cli, fut = self.q.pop(0); resp = self.cb(req, self.stype.Response())
        K.at(K.now() + _lat(100, cli.node._proc == self.node._proc), lambda: cli._answer(fut, resp))

class Client(_Entity):
    def __init__(self, node, stype, name, group):
        super().__init__(node, group); self.stype = stype; self.name = node._name_topic(name); self.q = []; self.created = K.now(); K.clis.append(self)
    def _srv(self): return next((s for s in K.srvs if s.alive and s.name == self.name and s.node._alive() and s.node._dom() == self.node._dom()), None)
    def service_is_ready(self): s = self._srv(); return bool(s) and K.now() >= max(self.created, s.node._created) + DISCOVERY
    def wait_for_service(self, timeout_sec=None):
        end = K.now() + (timeout_sec if timeout_sec is not None else 30.0)
        while not self.service_is_ready() and K.now() < end: K.sleep(0.01)
        return self.service_is_ready()
    def call_async(self, req):
        fut = Future(); s = self._srv()
        if s is None or not self.service_is_ready(): return fut
        K.at(K.now() + _lat(100, s.node._proc == self.node._proc), lambda: (s.q.append((req, self, fut)), _wake(s.node)))
        return fut
    def _answer(self, fut, resp): self.q.append((fut, resp)); _wake(self.node)
    def ready(self, t): return bool(self.q)
    def run(self): fut, resp = self.q.pop(0); fut.set_result(resp)
    def call(self, req, timeout_sec=None):
        fut = self.call_async(req)
        if K.in_cb is not None:                    # inside a callback: the answer needs this executor, which is busy waiting → stuck
            ex = K.in_cb[0]
            if ex.threads == 1 or self.group is K.in_cb[1].group:
                K.local += timeout_sec if timeout_sec is not None else MAX_SPIN
                if timeout_sec is None: raise RuntimeError("call() جوه callback والـ executor مشغول: البرنامج هيعلّق للأبد (deadlock). استخدم call_async")
                return None
        ex = _exec_of(self.node); end = K.now() + (timeout_sec if timeout_sec is not None else MAX_SPIN)
        while not fut.done() and K.now() < end: ex.spin_once(timeout_sec=0.01)
        return fut.result()
    def destroy(self): self.alive = False

class _Logger:
    def __init__(self, n): self.n = n
    def _p(self, lv, m): print(f"[{lv}] [{EPOCH + K.now():.9f}] [{self.n}]: {m}")
    def info(self, m, **k): self._p("INFO", m)
    def warn(self, m, **k): self._p("WARN", m)
    warning = warn
    def error(self, m, **k): self._p("ERROR", m)
    def debug(self, m, **k): pass

class Parameter:
    class Type: NOT_SET = 0; BOOL = 1; INTEGER = 2; DOUBLE = 3; STRING = 4
    def __init__(self, name, type_=None, value=None): self.name = name; self.value = value
    def get_parameter_value(self): return self

class Node:
    def __init__(self, node_name, *, namespace="", context=None, **kw):
        if not K.inited: raise RuntimeError("rclpy.init() لازم يتنادى الأول")
        self._name = node_name; self._ns = namespace; self._proc = K.cur_proc; self._created = K.now(); self._ents = []; self._params = {}
        self._default_group = MutuallyExclusiveCallbackGroup(); self._exec = None; K.nodes.append(self); self._dead = False
    def _alive(self): return not self._dead and K.procs[self._proc].alive
    def _dom(self): return K.procs[self._proc].domain
    def _name_topic(self, t): return t if t.startswith("/") else "/" + ((self._ns.strip("/") + "/") if self._ns else "") + t
    def get_name(self): return self._name
    def get_namespace(self): return self._ns or "/"
    def get_logger(self): return _Logger(self._name)
    def get_clock(self): return Clock()
    def _add(self, e): self._ents.append(e); _wake(self); return e
    def create_publisher(self, msg_type, topic, qos_profile, **kw): return self._add(Publisher(self, msg_type, topic, qos_profile))
    def create_subscription(self, msg_type, topic, callback, qos_profile, *, callback_group=None, **kw): return self._add(Subscription(self, msg_type, topic, callback, qos_profile, callback_group))
    def create_timer(self, timer_period_sec, callback, callback_group=None, **kw): return self._add(Timer(self, timer_period_sec, callback, callback_group))
    def create_service(self, srv_type, srv_name, callback, *, callback_group=None, **kw): return self._add(Service(self, srv_type, srv_name, callback, callback_group))
    def create_client(self, srv_type, srv_name, *, callback_group=None, **kw): return self._add(Client(self, srv_type, srv_name, callback_group))
    def destroy_timer(self, t): t.cancel()
    def destroy_publisher(self, p): p.destroy()
    def destroy_subscription(self, s): s.destroy()
    def destroy_node(self):
        self._dead = True
        for e in self._ents: e.alive = False
        if self._exec: self._exec.remove_node(self)
    def declare_parameter(self, name, value=None, *a, **k): self._params.setdefault(name, value); return Parameter(name, value=self._params[name])
    def get_parameter(self, name): return Parameter(name, value=self._params.get(name))
    def set_parameters(self, ps):
        for p in ps: self._params[p.name] = p.value
        return [types.SimpleNamespace(successful=True) for _ in ps]
    def get_topic_names_and_types(self):
        out = {}
        for e in K.pubs + K.subs:
            if e.alive and e.node._alive() and e.node._dom() == self._dom() and K.now() >= e.created + DISCOVERY:
                out.setdefault(e.topic, set()).add(e.mtype.__module__.replace(".", "/") + "/" + e.mtype.__name__)
        return sorted((k, sorted(v)) for k, v in out.items())
    def count_subscribers(self, t): return len([s for s in K.subs if s.alive and s.topic == self._name_topic(t) and s.node._dom() == self._dom()])
    def count_publishers(self, t): return len([p for p in K.pubs if p.alive and p.topic == self._name_topic(t) and p.node._dom() == self._dom()])

# ---------------------------------------------------------------- executors (one engine: threads, groups, the GIL)
def _exec_of(node):
    if node._exec is None:
        if node._proc != "main":
            ex = K.auto.get(node._proc)
            if ex is None: ex = K.auto[node._proc] = _Auto(node._proc)
        else: ex = SingleThreadedExecutor()
        ex.add_node(node)
    return node._exec
def _wake(node):
    ex = node._exec
    if ex is None and node._proc != "main": ex = _exec_of(node)
    if isinstance(ex, _Auto): K.at(K.t, ex.pump)

class Executor:
    def __init__(self, num_threads=1, *, context=None):
        self.threads = max(1, int(num_threads or 1)); self.free = [0.0] * self.threads; self.nodes = []; self.gil = 0.0; self.stop = False
    def add_node(self, n):
        if n._exec is not None and n._exec is not self: n._exec.remove_node(n)
        n._exec = self
        if n not in self.nodes: self.nodes.append(n)
        return True
    def remove_node(self, n):
        if n in self.nodes: self.nodes.remove(n)
        if n._exec is self: n._exec = None
    def get_nodes(self): return list(self.nodes)
    def shutdown(self, timeout_sec=None): self.stop = True; return True
    def _items(self):
        out = []
        for n in self.nodes:
            if not n._alive(): continue
            out += [e for e in n._ents if isinstance(e, Timer) and e.alive]
            out += [e for e in n._ents if not isinstance(e, Timer) and e.alive and hasattr(e, "ready")]
        return out
    def _start_time(self, e, t):     # earliest this item can start: a free thread, its group free, and the GIL
        th = min(self.free); g = 0.0 if e.group.reentrant else e.group.busy
        return max(t, th, g, self.gil)
    def _ready(self, t):
        for e in self._items():
            if e.ready(t) and self._start_time(e, t) <= t + 1e-12: return e
        return None
    def _run(self, e):
        i = self.free.index(min(self.free)); s = K.t
        K.in_cb = (self, e); K.local = 0.0; K.cpu = 0.0
        try: e.run()
        finally:
            d, c = K.local, K.cpu; K.in_cb = None; K.local = 0.0; K.cpu = 0.0
        self.free[i] = s + d
        if not e.group.reentrant: e.group.busy = s + d
        if c > 0: self.gil = s + d if c > 0.5 * d else s + c          # pure-Python work keeps the GIL
        if d > 0: K.at(s + d, lambda: _wake(e.node) if isinstance(self, _Auto) else None)
    def _next_time(self, t, events=True):
        cand = [ev[0] for ev in K.ev[:1]] if events else []
        for e in self._items():
            if isinstance(e, Timer) and not e.canceled: cand.append(max(e.due, self._start_time(e, e.due)))
            elif e.ready(t): cand.append(self._start_time(e, t))
        cand = [c for c in cand if c > t]
        return min(cand) if cand else None
    def spin_once(self, timeout_sec=None):
        limit = K.t + (timeout_sec if timeout_sec is not None and timeout_sec >= 0 else MAX_SPIN)
        while True:
            K.advance(K.t)
            e = self._ready(K.t)
            if e is not None: self._run(e); return
            nt = self._next_time(K.t)
            if nt is None or nt > limit: K.advance(limit); return
            K.advance(nt)
    def spin_once_until_future_complete(self, future, timeout_sec=None): self.spin_once(timeout_sec)
    def spin_until_future_complete(self, future, timeout_sec=None):
        end = K.t + (timeout_sec if timeout_sec is not None else MAX_SPIN)
        while not future.done() and K.t < end: self.spin_once(timeout_sec=min(0.1, end - K.t))
    def spin(self):
        if K.sim and self.nodes and all(n._proc != "main" for n in self.nodes):
            for n in list(self.nodes): self.remove_node(n); _exec_of(n); _wake(n)
            raise _Detach()
        end = K.t + MAX_SPIN; self.stop = False
        while not self.stop and K.inited and K.t < end and any(n._alive() for n in self.nodes): self.spin_once(timeout_sec=0.1)
        if K.t >= end and not self.stop: print(f"⏱ روبو ROS: المحاكاة وقفت بعد {MAX_SPIN:g} ثانية (spin مابيخلصش لوحده)")
class SingleThreadedExecutor(Executor):
    def __init__(self, *, context=None): super().__init__(1)
class MultiThreadedExecutor(Executor):
    def __init__(self, num_threads=None, *, context=None): super().__init__(num_threads or 4)
class EventsExecutor(SingleThreadedExecutor): pass

class _Auto(Executor):               # the executor of another process: it spins by itself
    def __init__(self, proc): super().__init__(1); self.proc = proc; self.sched = None
    def pump(self):
        if not K.procs[self.proc].alive: return
        for _ in range(1000):
            e = self._ready(K.t)
            if e is None: break
            self._run(e)
        nt = self._next_time(K.t, events=False)
        if nt is not None and (self.sched is None or self.sched <= K.t or nt < self.sched): self.sched = nt; K.at(nt, self.pump)

# ---------------------------------------------------------------- rclpy functions
def init(args=None, context=None, domain_id=None):
    K.inited = True
    if domain_id is not None: K.procs["main"].domain = domain_id
def ok(context=None): return K.inited
def shutdown(context=None): K.inited = False
def try_shutdown(context=None): K.inited = False
def create_node(name, **kw): return Node(name, **kw)
_global_exec = [None]
def get_global_executor():
    if _global_exec[0] is None: _global_exec[0] = SingleThreadedExecutor()
    return _global_exec[0]
def spin_once(node, *, executor=None, timeout_sec=None):
    ex = executor or (node._exec if isinstance(node._exec, Executor) and not isinstance(node._exec, _Auto) else get_global_executor()); ex.add_node(node); ex.spin_once(timeout_sec)
class _Detach(BaseException): pass       # Robo Sim: rclpy.spin() in a launched file hands its nodes to that «program» and returns
def spin(node, executor=None):
    if K.sim and node._proc != "main": _exec_of(node); _wake(node); raise _Detach()
    ex = executor or get_global_executor(); ex.add_node(node); ex.spin()
def spin_until_future_complete(node, future, executor=None, timeout_sec=None):
    ex = executor or get_global_executor(); ex.add_node(node); ex.spin_until_future_complete(future, timeout_sec)

# ---------------------------------------------------------------- actions (client side; the servers are inside turtlesim)
class GoalStatus: STATUS_UNKNOWN = 0; STATUS_ACCEPTED = 1; STATUS_EXECUTING = 2; STATUS_CANCELING = 3; STATUS_SUCCEEDED = 4; STATUS_CANCELED = 5; STATUS_ABORTED = 6
class _GoalHandle:
    def __init__(self, client, gid): self.client = client; self.goal_id = gid; self.accepted = True; self.status = 1; self._res = Future()
    def get_result_async(self): return self._res
    def cancel_goal_async(self):
        f = Future(); srv = self.client._srv()
        if srv: K.at(K.now() + _lat(100, False), lambda: srv._cancel(self.goal_id, self.client, f))
        return f
class ActionClient:
    def __init__(self, node, action_type, action_name, **kw): self.node = node; self.atype = action_type; self.name = node._name_topic(action_name); self.created = K.now(); self._cb = _Cb(node)
    def _srv(self): return next((s for s in _ACTION_SERVERS if s.name == self.name and s.node._alive() and s.node._dom() == self.node._dom()), None)
    def server_is_ready(self): s = self._srv(); return bool(s) and K.now() >= max(self.created, s.node._created) + DISCOVERY
    def wait_for_server(self, timeout_sec=None):
        end = K.now() + (timeout_sec if timeout_sec is not None else 30.0)
        while not self.server_is_ready() and K.now() < end: K.sleep(0.01)
        return self.server_is_ready()
    def send_goal_async(self, goal, feedback_callback=None):
        f = Future(); s = self._srv()
        if s: K.at(K.now() + _lat(100, False), lambda: s._goal(goal, self, f, feedback_callback))
        return f
    def destroy(self): pass
class _Cb:                            # callbacks from the action server run in the client's executor
    def __init__(self, node): self.node = node; self.q = []; self.group = node._default_group; self.alive = True; node._ents.append(self)
    def ready(self, t): return bool(self.q)
    def run(self): fn = self.q.pop(0); fn()
    def push(self, fn): self.q.append(fn); _wake(self.node)
_ACTION_SERVERS = []
class _ActionServer:
    def __init__(self, node, name, on_goal, on_cancel): self.node = node; self.name = node._name_topic(name); self.on_goal = on_goal; self.on_cancel = on_cancel; self.gid = itertools.count(1); _ACTION_SERVERS.append(self)
    def _goal(self, goal, cli, f, fb):
        gh = _GoalHandle(cli, next(self.gid)); gh.fb = fb; self.on_goal(gh, goal)
        K.at(K.now() + _lat(100, False), lambda: cli._cb.push(lambda: f.set_result(gh)))
    def feedback(self, gh, msg):
        if gh.fb: K.at(K.now() + _lat(100, False), lambda: gh.client._cb.push(lambda: gh.fb(types.SimpleNamespace(feedback=msg))))
    def finish(self, gh, status, result):
        gh.status = status; K.at(K.now() + _lat(100, False), lambda: gh.client._cb.push(lambda: gh._res.set_result(types.SimpleNamespace(status=status, result=result))))
    def _cancel(self, gid, cli, f):
        ok = self.on_cancel(gid); K.at(K.now() + _lat(100, False), lambda: cli._cb.push(lambda: f.set_result(types.SimpleNamespace(return_code=0 if ok else 1, goals_canceling=[gid] if ok else []))))

# ---------------------------------------------------------------- actions (server side, written by the user: rclpy.action.ActionServer)
# execute_callback runs as its own little thread: time.sleep() / rate.sleep() inside it lets the rest of the world go on
# (like a MultiThreadedExecutor + ReentrantCallbackGroup, the usual setup for a real action server)
class GoalResponse: REJECT = 1; ACCEPT = 2
class CancelResponse: REJECT = 1; ACCEPT = 2
class ServerGoalHandle:
    def __init__(self, srv, gh, req): self._srv = srv; self._gh = gh; self.request = req; self.goal_id = gh.goal_id; self._status = 1; self.is_cancel_requested = False
    @property
    def status(self): return self._status
    @property
    def is_active(self): return self._status in (1, 2, 3)
    def execute(self): self._status = 2
    def publish_feedback(self, fb): self._srv.feedback(self._gh, fb)
    def succeed(self): self._status = 4
    def abort(self): self._status = 6
    def canceled(self): self._status = 5
class ActionServer:
    def __init__(self, node, action_type, action_name, execute_callback, *, goal_callback=None, cancel_callback=None, callback_group=None, **kw):
        self.node = node; self.atype = action_type; self.execute_cb = execute_callback
        self.goal_cb = goal_callback or (lambda g: GoalResponse.ACCEPT); self.cancel_cb = cancel_callback or (lambda g: CancelResponse.REJECT)
        self.handles = {}; self.srv = _ActionServer(node, action_name, self._on_goal, self._on_cancel)
    def _on_goal(self, gh, goal):
        if self.goal_cb(goal) != GoalResponse.ACCEPT: gh.accepted = False; gh.status = 6; return
        sg = ServerGoalHandle(self.srv, gh, goal); self.handles[gh.goal_id] = sg
        K.at(K.now() + 0.001, lambda: self._run(sg))
    def _run(self, sg):
        sg.execute(); prev = K.cur_proc; K.cur_proc = self.node._proc
        try: res = self.execute_cb(sg)
        finally: K.cur_proc = prev
        if res is None: res = self.atype.Result()
        if sg._status in (1, 2, 3): sg._status = 6        # returned without succeed()/canceled(): aborted (as rclpy says)
        self.srv.finish(sg._gh, sg._status, res); self.handles.pop(sg.goal_id, None)
    def _on_cancel(self, gid):
        sg = self.handles.get(gid)
        if not sg or self.cancel_cb(sg) != CancelResponse.ACCEPT: return False
        sg.is_cancel_requested = True; sg._status = 3; return True
    def destroy(self): pass
NavigateToPose = _action("nav2_msgs.action", "NavigateToPose", dict(pose=PoseStamped, behavior_tree=""), dict(error_code=0),
                         dict(current_pose=PoseStamped, distance_remaining=0.0, navigation_time=0.0, number_of_recoveries=0))

# ---------------------------------------------------------------- serialization
def serialize_message(m): return pickle.dumps(m)
def deserialize_message(b, t): return pickle.loads(b)

# ---------------------------------------------------------------- turtlesim (its own «process»), drawn on the turtle canvas
class _Turtlesim:
    def __init__(self, name="turtle1"):
        with process("turtlesim"):
            self.n = Node("turtlesim")
        self.name = name; self.x = self.y = 5.544445; self.th = 0.0; self.v = self.w = 0.0; self.cmd_t = -9.0; self.pen = True; self.color = "#B3B8FF"; self.width = 3
        self.pose_pub = self.n.create_publisher(TPose, f"/{name}/pose", 10)
        self.color_pub = self.n.create_publisher(Color, f"/{name}/color_sensor", 10)
        self.n.create_subscription(Twist, f"/{name}/cmd_vel", self.on_cmd, 10)
        self.n.create_service(TeleportAbsolute, f"/{name}/teleport_absolute", self.teleport)
        self.n.create_service(TeleportRelative, f"/{name}/teleport_relative", self.teleport_rel)
        self.n.create_service(SetPen, f"/{name}/set_pen", self.set_pen)
        self.goal = None; self.srv = _ActionServer(self.n, f"/{name}/rotate_absolute", self.on_goal, self.on_cancel)
        self.n.create_timer(0.016, self.update); K.turtles[name] = self; K.tracks.setdefault(name, [[(self.x, self.y)]]); self.k = 0; self._draw(True)
    def _draw(self, jump=False):
        if not K.draw: return
        try:
            import js
            js._tstep((self.x - 5.544445) * 40, (self.y - 5.544445) * 40, math.degrees(self.th) % 360, bool(self.pen and not jump), self.color, self.width, True, "")
        except Exception: pass
    def on_cmd(self, m): self.v, self.w, self.cmd_t = m.linear.x, m.angular.z, K.now()
    def update(self):
        dt = 0.016
        if K.now() - self.cmd_t > 1.0: self.v = self.w = 0.0          # no command for 1 s: stop (like the real turtlesim)
        if self.goal:
            gh, target = self.goal; rem = (target - self.th + math.pi) % (2 * math.pi) - math.pi
            if abs(rem) < 0.02: self.srv.finish(gh, 4, RotateAbsolute.Result(delta=rem)); self.goal = None; self.w = 0.0
            else: self.w = 1.0 if rem > 0 else -1.0; self.cmd_t = K.now(); self.srv.feedback(gh, RotateAbsolute.Feedback(remaining=rem))
        self.th = (self.th + self.w * dt + math.pi) % (2 * math.pi) - math.pi
        self.x = min(11.088889, max(0.0, self.x + self.v * math.cos(self.th) * dt)); self.y = min(11.088889, max(0.0, self.y + self.v * math.sin(self.th) * dt))
        self.color_pub.publish(Color(r=69, g=86, b=255))
        self.pose_pub.publish(TPose(x=self.x, y=self.y, theta=self.th, linear_velocity=self.v, angular_velocity=self.w))
        if self.v or self.w:
            K.tracks[self.name][-1].append((self.x, self.y)); self.k += 1
            if self.k % 3 == 0: self._draw()
    def teleport(self, req, resp):
        self.x, self.y, self.th = req.x, req.y, req.theta; K.tracks[self.name].append([(self.x, self.y)]); self._draw(True); return resp
    def teleport_rel(self, req, resp):
        self.th += req.angular; self.x += req.linear * math.cos(self.th); self.y += req.linear * math.sin(self.th); self._draw(); return resp
    def set_pen(self, req, resp): self.color = "#%02x%02x%02x" % (req.r, req.g, req.b); self.width = req.width; self.pen = not req.off; return resp
    def on_goal(self, gh, goal):
        if self.goal: self.srv.finish(self.goal[0], 6, RotateAbsolute.Result(delta=0.0))   # a new goal replaces the old one (aborted)
        self.goal = (gh, goal.theta)
    def on_cancel(self, gid):
        if self.goal and self.goal[0].goal_id == gid: self.srv.finish(self.goal[0], 5, RotateAbsolute.Result(delta=0.0)); self.goal = None; self.w = 0.0; return True
        return False

# ---------------------------------------------------------------- tf2
class LookupException(Exception): pass
class ConnectivityException(Exception): pass
class ExtrapolationException(Exception): pass
TransformException = Exception
def _qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return (aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz)
def _qrot(q, v):
    x, y, z, w = q; p = _qmul(_qmul(q, (v[0], v[1], v[2], 0.0)), (-x, -y, -z, w)); return p[:3]
def _qinv(q): return (-q[0], -q[1], -q[2], q[3])
def _slerp(a, b, f):
    d = sum(i * j for i, j in zip(a, b))
    if d < 0: b = tuple(-i for i in b); d = -d
    if d > 0.9995: r = tuple(i + f * (j - i) for i, j in zip(a, b))
    else:
        th = math.acos(d); s = math.sin(th); r = tuple((math.sin((1 - f) * th) * i + math.sin(f * th) * j) / s for i, j in zip(a, b))
    n = math.sqrt(sum(i * i for i in r)); return tuple(i / n for i in r)
class Buffer:
    def __init__(self, cache_time=None, node=None):
        self.cache = (cache_time.nanoseconds / 1e9) if cache_time else 10.0; self.dyn = {}; self.static = {}
    def _t(self, m): return (m.transform.translation.x, m.transform.translation.y, m.transform.translation.z), (m.transform.rotation.x, m.transform.rotation.y, m.transform.rotation.z, m.transform.rotation.w)
    def set_transform(self, m, authority):
        L = self.dyn.setdefault(m.child_frame_id, []); t = m.header.stamp.sec + m.header.stamp.nanosec / 1e9
        L.append((t, m.header.frame_id) + self._t(m)); L.sort(key=lambda r: r[0])
        while L and L[-1][0] - L[0][0] > self.cache: L.pop(0)
        return True
    def set_transform_static(self, m, authority): self.static[m.child_frame_id] = (m.header.frame_id,) + self._t(m); return True
    def _edge(self, child, t):        # child → parent at time t (None = latest)
        if child in self.static: p, tr, q = self.static[child]; return p, tr, q
        L = self.dyn.get(child)
        if not L: return None
        if t is None: r = L[-1]; return r[1], r[2], r[3]
        if t > L[-1][0] + 1e-9: raise ExtrapolationException(f"Lookup would require extrapolation into the future.  Requested time {t:.6f} but the latest data is at time {L[-1][0]:.6f}, when looking up transform from frame [{child}]")
        if t < L[0][0] - 1e-9: raise ExtrapolationException(f"Lookup would require extrapolation into the past.  Requested time {t:.6f} but the earliest data is at time {L[0][0]:.6f}")
        for a, b in zip(L, L[1:]):
            if a[0] <= t <= b[0]:
                f = 0.0 if b[0] == a[0] else (t - a[0]) / (b[0] - a[0])
                return a[1], tuple(x + f * (y - x) for x, y in zip(a[2], b[2])), _slerp(a[3], b[3], f)
        r = L[-1]; return r[1], r[2], r[3]
    def _to_root(self, frame, t):
        tr, q, path = (0.0, 0.0, 0.0), (0.0, 0.0, 0.0, 1.0), [frame]
        while True:
            e = self._edge(path[-1], t)
            if e is None: return path[-1], tr, q
            p, et, eq = e; tr = tuple(a + b for a, b in zip(_qrot(eq, tr), et)); q = _qmul(eq, q); path.append(p)
            if len(path) > 50: raise LookupException("loop in the tf tree")
    def lookup_transform(self, target_frame, source_frame, time, timeout=None):
        t = None if (time is None or time.nanoseconds == 0) else time.nanoseconds / 1e9
        if t is not None and t > EPOCH / 2: t -= EPOCH
        ra, ta, qa = self._to_root(source_frame, t); rb, tb, qb = self._to_root(target_frame, t)
        if ra != rb: raise LookupException(f'"{target_frame}" passed to lookupTransform argument target_frame does not exist. ' if target_frame not in self.dyn and target_frame not in self.static and rb == target_frame and ra != target_frame else f"Could not find a connection between '{target_frame}' and '{source_frame}' because they are not part of the same tree.")
        qi = _qinv(qb); q = _qmul(qi, qa); tr = _qrot(qi, tuple(a - b for a, b in zip(ta, tb)))
        m = TransformStamped(); m.header.frame_id = target_frame; m.child_frame_id = source_frame; m.header.stamp = time.to_msg() if time is not None else TimeMsg()
        m.transform.translation.x, m.transform.translation.y, m.transform.translation.z = tr; m.transform.rotation.x, m.transform.rotation.y, m.transform.rotation.z, m.transform.rotation.w = q
        return m
    def can_transform(self, target_frame, source_frame, time, timeout=None):
        try: self.lookup_transform(target_frame, source_frame, time); return True
        except Exception: return False
class TransformBroadcaster:
    def __init__(self, node, qos=100): self.p = node.create_publisher(TFMessage, "/tf", qos)
    def sendTransform(self, ts): self.p.publish(TFMessage(transforms=ts if isinstance(ts, list) else [ts]))
class StaticTransformBroadcaster:
    def __init__(self, node, qos=None): self.p = node.create_publisher(TFMessage, "/tf_static", QoSProfile(depth=1, durability=DurabilityPolicy.TRANSIENT_LOCAL))
    def sendTransform(self, ts): self.p.publish(TFMessage(transforms=ts if isinstance(ts, list) else [ts]))
class TransformListener:
    def __init__(self, buffer, node, spin_thread=False, **kw):
        node.create_subscription(TFMessage, "/tf", lambda m: [buffer.set_transform(t, "listener") for t in m.transforms], 100)
        node.create_subscription(TFMessage, "/tf_static", lambda m: [buffer.set_transform_static(t, "listener") for t in m.transforms], QoSProfile(depth=100, durability=DurabilityPolicy.TRANSIENT_LOCAL))
def do_transform_point(ps, tf):
    q = tf.transform.rotation; r = _qrot((q.x, q.y, q.z, q.w), (ps.point.x, ps.point.y, ps.point.z))
    out = PointStamped(); out.header.frame_id = tf.header.frame_id; out.header.stamp = ps.header.stamp
    out.point.x, out.point.y, out.point.z = r[0] + tf.transform.translation.x, r[1] + tf.transform.translation.y, r[2] + tf.transform.translation.z; return out

# ---------------------------------------------------------------- rosbag2_py (files in the browser's memory)
class StorageOptions:
    def __init__(self, uri="", storage_id="mcap", **kw): self.uri = uri; self.storage_id = storage_id
class ConverterOptions:
    def __init__(self, input_serialization_format="cdr", output_serialization_format="cdr"): pass
class TopicMetadata:
    def __init__(self, name="", type="", serialization_format="cdr", id=0, **kw): self.name = name; self.type = type; self.serialization_format = serialization_format
class SequentialWriter:
    def open(self, so, co): self.uri = so.uri; os.makedirs(self.uri, exist_ok=True); self.f = open(os.path.join(self.uri, "bag.robo"), "wb"); self.topics = {}
    def create_topic(self, md): self.topics[md.name] = md.type; pickle.dump(("topic", md.name, md.type), self.f)
    def write(self, topic, data, t): pickle.dump(("msg", topic, bytes(data), int(t)), self.f)
    def close(self): self.f.close()
    def __del__(self):
        try: self.f.close()
        except Exception: pass
class SequentialReader:
    def open(self, so, co):
        self.rows = []; self.topics = {}
        with open(os.path.join(so.uri, "bag.robo"), "rb") as f:
            while True:
                try: r = pickle.load(f)
                except EOFError: break
                if r[0] == "topic": self.topics[r[1]] = r[2]
                else: self.rows.append(r[1:])
        self.rows.sort(key=lambda r: r[2]); self.i = 0
    def get_all_topics_and_types(self): return [TopicMetadata(name=k, type=v) for k, v in self.topics.items()]
    def has_next(self): return self.i < len(self.rows)
    def read_next(self): r = self.rows[self.i]; self.i += 1; return r
def _tname(t): return t.__module__.replace(".", "/") + "/" + t.__name__

# ---------------------------------------------------------------- «processes», and the ros2 command line tools we need
class process:
    """Nodes made inside \`with process("teleop"):\` live in another program: they spin by themselves.
    process("x", domain=42) puts them on another ROS_DOMAIN_ID."""
    def __init__(self, name, domain=None):
        self.name = name; self.domain = domain
    def __enter__(self):
        p = K.procs.get(self.name)
        if p is None or not p.alive: K.procs[self.name] = _Proc(self.name, K.procs["main"].domain if self.domain is None else self.domain)
        elif self.domain is not None: p.domain = self.domain
        self.prev = K.cur_proc; K.cur_proc = self.name; return self
    def __exit__(self, *a): K.cur_proc = self.prev
def kill(name):
    """kill -9: the program stops at once (its nodes stop publishing and listening)."""
    if name in K.procs: K.procs[name].alive = False
    for n in K.nodes:
        if n._proc == name: n._dead = True
def turtlesim(name="turtle1"):
    """ros2 run turtlesim turtlesim_node"""
    return _Turtlesim(name)
def bag_record(uri, topics):
    """ros2 bag record -o uri topics…  (call stop() on the result to close the file)"""
    with process("ros2_bag_record"):
        n = Node("rosbag2_recorder")
    w = SequentialWriter(); w.open(StorageOptions(uri=uri), ConverterOptions())
    for t in topics:
        typ = next((p.mtype for p in K.pubs if p.topic == t), None)
        if typ is None: continue
        w.create_topic(TopicMetadata(name=t, type=_tname(typ)))
        n.create_subscription(typ, t, (lambda m, t=t: w.write(t, serialize_message(m), int((EPOCH + K.now()) * 1e9))), 100)
    return types.SimpleNamespace(stop=lambda: (kill("ros2_bag_record"), w.close()))
def bag_play(uri, rate=1.0, delay=0.0):
    """ros2 bag play uri -r rate --delay delay (starts now and plays by itself)"""
    r = SequentialReader(); r.open(StorageOptions(uri=uri), ConverterOptions()); rows = r.rows
    if not rows: return
    with process("ros2_bag_play"):
        n = Node("rosbag2_player")
    mods = {}
    pubs = {}
    for t, typ in r.topics.items():
        cls = _type_of(typ); pubs[t] = n.create_publisher(cls, t, 100)
    t0 = rows[0][2]; start = K.now() + delay
    for topic, data, t in rows:
        K.at(start + (t - t0) / 1e9 / rate, (lambda p=pubs[topic], d=data: p.publish(deserialize_message(d, None))))
    return start + (rows[-1][2] - t0) / 1e9 / rate
def topic_list(domain=None):
    """ros2 topic list (ROS_DOMAIN_ID=domain)"""
    d = K.procs["main"].domain if domain is None else domain
    return sorted({e.topic for e in K.pubs + K.subs if e.alive and e.node._alive() and e.node._dom() == d and K.now() >= e.created + DISCOVERY})
def network(loss=0.0):
    """Lose this share of the packets between programs (0.05 = 5%)."""
    K.loss = float(loss)
def _type_of(name):
    pkg, _, cls = name.split("/"); m = sys.modules.get(pkg + ".msg"); return getattr(m, cls)
def plot_turtles(title="turtlesim"):
    """Draw where every turtle went (a matplotlib picture, for the lessons)."""
    try:
        import matplotlib.pyplot as plt
    except Exception: return
    fig, ax = plt.subplots(figsize=(4.6, 4.6)); ax.set_facecolor("#4556FF")
    for name, segs in K.tracks.items():
        for s in segs:
            if len(s) > 1: ax.plot([p[0] for p in s], [p[1] for p in s], color="#B3B8FF", lw=2)
        t = K.turtles.get(name)
        if t: ax.plot([t.x], [t.y], marker=(3, 0, math.degrees(t.th) - 90), ms=14, color="#FFD43B")
    ax.set_xlim(0, 11.09); ax.set_ylim(0, 11.09); ax.set_aspect("equal"); ax.set_title(title); ax.set_xlabel("x (m)"); ax.set_ylabel("y (m)")
    plt.show()
def now(): return K.now()

# ---------------------------------------------------------------- register the modules
def _install():
    r = _mod("rclpy")
    for k, v in dict(init=init, ok=ok, shutdown=shutdown, try_shutdown=try_shutdown, create_node=create_node, spin=spin, spin_once=spin_once,
                     spin_until_future_complete=spin_until_future_complete, get_global_executor=get_global_executor).items(): setattr(r, k, v)
    _mod("rclpy.node").Node = Node; r.node = sys.modules["rclpy.node"]
    q = _mod("rclpy.qos")
    for k, v in dict(QoSProfile=QoSProfile, ReliabilityPolicy=ReliabilityPolicy, DurabilityPolicy=DurabilityPolicy, HistoryPolicy=HistoryPolicy,
                     QoSReliabilityPolicy=ReliabilityPolicy, QoSDurabilityPolicy=DurabilityPolicy, QoSHistoryPolicy=HistoryPolicy,
                     qos_profile_sensor_data=qos_profile_sensor_data, qos_profile_system_default=qos_profile_system_default).items(): setattr(q, k, v)
    e = _mod("rclpy.executors")
    for k, v in dict(Executor=Executor, SingleThreadedExecutor=SingleThreadedExecutor, MultiThreadedExecutor=MultiThreadedExecutor, EventsExecutor=EventsExecutor,
                     ExternalShutdownException=type("ExternalShutdownException", (Exception,), {})).items(): setattr(e, k, v)
    g = _mod("rclpy.callback_groups"); g.MutuallyExclusiveCallbackGroup = MutuallyExclusiveCallbackGroup; g.ReentrantCallbackGroup = ReentrantCallbackGroup
    _mod("rclpy.time").Time = Time; _mod("rclpy.duration").Duration = Duration; _mod("rclpy.clock").Clock = Clock
    _mod("rclpy.task").Future = Future; _mod("rclpy.parameter").Parameter = Parameter
    s = _mod("rclpy.serialization"); s.serialize_message = serialize_message; s.deserialize_message = deserialize_message
    a = _mod("rclpy.action"); a.ActionClient = ActionClient; a.ActionServer = ActionServer; a.GoalResponse = GoalResponse; a.CancelResponse = CancelResponse; _mod("rclpy.action.server").ServerGoalHandle = ServerGoalHandle; _mod("nav2_msgs.action").NavigateToPose = NavigateToPose; _mod("action_msgs.msg").GoalStatus = GoalStatus
    _mod("builtin_interfaces.msg").Time = TimeMsg; sys.modules["builtin_interfaces.msg"].Duration = DurationMsg
    sm = _mod("std_msgs.msg"); sm.Header = Header
    for k, v in STD.items(): setattr(sm, k, v)
    gm = _mod("geometry_msgs.msg")
    for c in (Vector3, Point, Quaternion, Twist, Transform, TransformStamped, PointStamped, Pose, PoseStamped, PoseWithCovariance, TwistWithCovariance, TwistStamped, Pose2D): setattr(gm, c.__name__, c)
    sn = _mod("sensor_msgs.msg"); sn.Image = Image; sn.Temperature = Temperature; sn.Range = Range; sn.LaserScan = LaserScan; sn.Imu = Imu; sn.JointState = JointState; sn.BatteryState = BatteryState
    nm = _mod("nav_msgs.msg"); nm.Odometry = Odometry; nm.Path = Path; nm.OccupancyGrid = OccupancyGrid; nm.MapMetaData = MapMetaData
    vm = _mod("visualization_msgs.msg"); vm.Marker = Marker; vm.MarkerArray = MarkerArray
    _mod("rosgraph_msgs.msg").Clock = ClockMsg; sys.modules["std_msgs.msg"].ColorRGBA = ColorRGBA
    _mod("tf2_msgs.msg").TFMessage = TFMessage
    _mod("turtlesim.msg").Pose = TPose; sys.modules["turtlesim.msg"].Color = Color
    ts = _mod("turtlesim.srv"); ts.TeleportAbsolute = TeleportAbsolute; ts.TeleportRelative = TeleportRelative; ts.SetPen = SetPen; ts.Spawn = Spawn; ts.Kill = Kill
    _mod("turtlesim.action").RotateAbsolute = RotateAbsolute
    ss = _mod("std_srvs.srv"); ss.Empty = EmptySrv; ss.Trigger = Trigger; ss.SetBool = SetBool
    _mod("example_interfaces.srv").AddTwoInts = AddTwoInts; _mod("example_interfaces.action").Fibonacci = Fibonacci
    em = _mod("example_interfaces.msg")
    for k, v in STD.items(): setattr(em, k, v)
    t2 = _mod("tf2_ros")
    for k, v in dict(Buffer=Buffer, TransformListener=TransformListener, TransformBroadcaster=TransformBroadcaster, StaticTransformBroadcaster=StaticTransformBroadcaster,
                     LookupException=LookupException, ConnectivityException=ConnectivityException, ExtrapolationException=ExtrapolationException,
                     TransformException=TransformException).items(): setattr(t2, k, v)
    sys.modules["tf2_ros.buffer"] = t2; sys.modules["tf2_ros.transform_listener"] = t2; sys.modules["tf2_ros.transform_broadcaster"] = t2
    _mod("tf2_geometry_msgs").do_transform_point = do_transform_point
    rb = _mod("rosbag2_py")
    for c in (StorageOptions, ConverterOptions, TopicMetadata, SequentialWriter, SequentialReader): setattr(rb, c.__name__, c)
    me = sys.modules[__name__] if __name__ in sys.modules else None
    rr = _mod("robo_ros")
    for k in ("process", "kill", "turtlesim", "bag_record", "bag_play", "topic_list", "network", "plot_turtles", "now"): setattr(rr, k, globals()[k])
    rr._g = globals(); rr._K_ref = lambda: K; rr._Detach = _Detach; rr._ACTION_SERVERS = _ACTION_SERVERS; rr.EPOCH = EPOCH   # for robo_sim

def _robo_ros_begin():
    """Called before every run that imports ROS: a fresh world and the simulated clock."""
    K.reset(); _ACTION_SERVERS.clear(); _global_exec[0] = None; _install(); _patch()
def _robo_ros_end(): _unpatch()
builtins._robo_ros_begin = _robo_ros_begin; builtins._robo_ros_end = _robo_ros_end
K.reset(); _install()
`,P=`# «روبو سيم» (Robo Sim): a robot simulator with ROS 2 inside, for the browser (Robo Egypt Lab, 4 Dec 2026).
# Runs on «روبو ROS» (robo_ros.py: rclpy & co.). The world, the robot and its sensors are a «program» of their own that
# speaks standard ROS 2: /cmd_vel → the wheels; /odom + /tf, /scan (LaserScan), /imu, /range, /bumper, /line_sensors,
# /joint_states, /clock, /robot_description, and /ground_truth/odom (the true pose, like Gazebo's p3d plugin).
# The robot is described by a small URDF (TurtleBot3-Burger-like by default); its TF tree comes from it.
# launch() runs the user's files as separate programs (rclpy.spin hands the node over and the next file starts), keeps
# simulated time in step with the wall clock (real-time factor, pause, step), sends frames to the page, and answers
# the \`ros2\` command line typed in the page's terminal.
import math, json, time as _time, random, sys, re, types
import numpy as np
import robo_ros as RR
_rr = sys.modules["robo_ros"]
from rclpy.qos import QoSProfile, DurabilityPolicy, ReliabilityPolicy


# ------------------------------------------------------------------ worlds (metres; origin bottom-left)
def _rect(x, y, w, h): return [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]]
def _room(w, h): return _rect(0, 0, w, h)
WORLDS = {
    "empty": dict(name="Empty room", size=[6, 6], walls=_room(6, 6), boxes=[], cylinders=[], balls=[], lines=[], start=[1, 1, 0]),
    "corridor": dict(name="Corridor with turns", size=[8, 5], walls=_room(8, 5) + [[0, 1.2, 6.2, 1.2], [1.8, 2.5, 8, 2.5], [0, 3.8, 6.2, 3.8]],
                     boxes=[], cylinders=[], balls=[], lines=[], start=[0.6, 0.6, 0]),
    "maze": dict(name="Maze", size=[6, 6], walls=_room(6, 6) + [[1.5, 0, 1.5, 4.5], [3, 1.5, 3, 6], [4.5, 0, 4.5, 4.5], [1.5, 4.5, 2.4, 4.5], [3.6, 1.5, 4.5, 1.5]],
                 boxes=[], cylinders=[], balls=[], lines=[], start=[0.7, 0.7, math.pi / 2], goal=[5.3, 5.3]),
    "warehouse": dict(name="Warehouse", size=[10, 8], walls=_room(10, 8),
                      boxes=[[1.5, 1.5, 2.5, 0.6], [1.5, 3.7, 2.5, 0.6], [1.5, 5.9, 2.5, 0.6], [5.5, 1.5, 3, 0.6], [5.5, 3.7, 3, 0.6], [5.5, 5.9, 3, 0.6]],
                      cylinders=[[4.8, 4.0, 0.15], [9.0, 0.8, 0.2], [0.6, 7.2, 0.2]], balls=[], lines=[], start=[0.6, 0.6, 0]),
    "arena": dict(name="Ball arena", size=[5, 4], walls=_room(5, 4), boxes=[], cylinders=[[1.2, 2.8, 0.12], [3.8, 1.1, 0.12]],
                  balls=[[3.2, 2.4, 0.05, "#FF8A1F"]], lines=[], start=[0.8, 0.8, 0]),
    "line": dict(name="Line track", size=[6, 4], walls=_room(6, 4), boxes=[], cylinders=[], balls=[],
                 lines=[[[1, 1], [5, 1], [5.6, 1.6], [5.6, 2.4], [5, 3], [1, 3], [0.4, 2.4], [0.4, 1.6], [1, 1]]], start=[1.6, 1, 0]),
}

# ------------------------------------------------------------------ robot description (URDF-lite → URDF text + TF)
ROBOTS = {
    "burger": dict(name="robo_burger", radius=0.105, wheel_radius=0.033, wheel_separation=0.160, max_v=0.22, max_w=2.84, acc_v=1.0, acc_w=6.0,
                   lidar=dict(frame="base_scan", x=-0.032, z=0.172, samples=360, rate=5.0, range_min=0.12, range_max=3.5, noise=0.01),
                   imu=dict(frame="imu_link", x=-0.032, z=0.068, rate=100.0, gyro_noise=0.002, gyro_bias_walk=0.00002, acc_noise=0.02),
                   sonar=dict(frame="sonar_link", x=0.09, z=0.05, rate=20.0, fov=0.26, range_max=2.0, noise=0.005),
                   line=dict(x=0.08, spacing=0.03), encoders=dict(ticks=4096, slip=0.02, bias=-0.0015), odom_rate=30.0),
    "fast": dict(name="robo_fast", radius=0.12, wheel_radius=0.035, wheel_separation=0.2, max_v=0.6, max_w=4.0, acc_v=1.5, acc_w=8.0,
                 lidar=dict(frame="base_scan", x=0.0, z=0.2, samples=360, rate=10.0, range_min=0.1, range_max=8.0, noise=0.01),
                 imu=dict(frame="imu_link", x=0.0, z=0.07, rate=100.0, gyro_noise=0.002, gyro_bias_walk=0.00002, acc_noise=0.02),
                 sonar=dict(frame="sonar_link", x=0.11, z=0.05, rate=20.0, fov=0.26, range_max=4.0, noise=0.005),
                 line=dict(x=0.1, spacing=0.03), encoders=dict(ticks=4096, slip=0.03, bias=-0.001), odom_rate=50.0),
    # Part 11 (Dec 2026): four mecanum wheels — holonomic, so /cmd_vel linear.y moves it sideways
    "mecanum": dict(name="robo_mecanum", kind="mecanum", radius=0.14, wheel_radius=0.04, wheel_separation=0.24, lx=0.10, ly=0.12, max_v=0.4, max_w=2.5, acc_v=1.2, acc_w=6.0,
                    lidar=dict(frame="base_scan", x=0.0, z=0.18, samples=360, rate=10.0, range_min=0.12, range_max=6.0, noise=0.01),
                    imu=dict(frame="imu_link", x=0.0, z=0.07, rate=100.0, gyro_noise=0.002, gyro_bias_walk=0.00002, acc_noise=0.02),
                    sonar=dict(frame="sonar_link", x=0.13, z=0.05, rate=20.0, fov=0.26, range_max=3.0, noise=0.005),
                    line=dict(x=0.1, spacing=0.03), encoders=dict(ticks=4096, slip=0.03, bias=0.0), odom_rate=50.0),
}
def urdf(R):
    w = R["wheel_separation"] / 2; L, I, S = R["lidar"], R["imu"], R["sonar"]
    if R.get("kind") == "mecanum": return _urdf_mecanum(R)
    j = lambda n, p, c, x=0, y=0, z=0, t="fixed": f'  <joint name="{n}" type="{t}"><parent link="{p}"/><child link="{c}"/><origin xyz="{x} {y} {z}" rpy="0 0 0"/>' + ('<axis xyz="0 1 0"/>' if t == "continuous" else "") + '</joint>\\n'
    return (f'<?xml version="1.0"?>\\n<robot name="{R["name"]}">\\n' + "".join(f'  <link name="{n}"/>\\n' for n in ("base_footprint", "base_link", "wheel_left_link", "wheel_right_link", L["frame"], I["frame"], S["frame"]))
            + j("base_joint", "base_footprint", "base_link", z=0.010) + j("wheel_left_joint", "base_link", "wheel_left_link", y=w, z=0.023, t="continuous")
            + j("wheel_right_joint", "base_link", "wheel_right_link", y=-w, z=0.023, t="continuous") + j("scan_joint", "base_link", L["frame"], x=L["x"], z=L["z"])
            + j("imu_joint", "base_link", I["frame"], x=I["x"], z=I["z"]) + j("sonar_joint", "base_link", S["frame"], x=S["x"], z=S["z"]) + "</robot>\\n")
def _urdf_mecanum(R):
    L, I, S, lx, ly = R["lidar"], R["imu"], R["sonar"], R["lx"], R["ly"]
    j = lambda n, p, c, x=0, y=0, z=0, t="fixed": f'  <joint name="{n}" type="{t}"><parent link="{p}"/><child link="{c}"/><origin xyz="{x} {y} {z}" rpy="0 0 0"/>' + ('<axis xyz="0 1 0"/>' if t == "continuous" else "") + '</joint>\\n'
    W = [("front_left", lx, ly), ("front_right", lx, -ly), ("rear_left", -lx, ly), ("rear_right", -lx, -ly)]
    return (f'<?xml version="1.0"?>\\n<robot name="{R["name"]}">\\n' + "".join(f'  <link name="{n}"/>\\n' for n in ["base_footprint", "base_link"] + [f"wheel_{k}_link" for k, _, _ in W] + [L["frame"], I["frame"], S["frame"]])
            + j("base_joint", "base_footprint", "base_link", z=0.010) + "".join(j(f"wheel_{k}_joint", "base_link", f"wheel_{k}_link", x=x, y=y, z=0.03, t="continuous") for k, x, y in W)
            + j("scan_joint", "base_link", L["frame"], x=L["x"], z=L["z"]) + j("imu_joint", "base_link", I["frame"], x=I["x"], z=I["z"]) + j("sonar_joint", "base_link", S["frame"], x=S["x"], z=S["z"]) + "</robot>\\n")
def parse_urdf(text):
    """The fixed/continuous joints of a URDF: [(name, type, parent, child, xyz, rpy)]."""
    out = []
    for m in re.finditer(r'<joint\\s+name="([^"]+)"\\s+type="([^"]+)"\\s*>(.*?)</joint>', text, re.S):
        body = m.group(3); p = re.search(r'<parent\\s+link="([^"]+)"', body).group(1); c = re.search(r'<child\\s+link="([^"]+)"', body).group(1)
        o = re.search(r'<origin([^>]*)/>', body); xyz = [0.0] * 3; rpy = [0.0] * 3
        if o:
            a = re.search(r'xyz="([^"]+)"', o.group(1)); b = re.search(r'rpy="([^"]+)"', o.group(1))
            if a: xyz = [float(v) for v in a.group(1).split()]
            if b: rpy = [float(v) for v in b.group(1).split()]
        out.append((m.group(1), m.group(2), p, c, xyz, rpy))
    return out

def _q(yaw): return (0.0, 0.0, math.sin(yaw / 2), math.cos(yaw / 2))
def _tf(parent, child, t, x, y, z, yaw):
    m = RR_msgs.TransformStamped(); m.header.frame_id = parent; m.child_frame_id = child; m.header.stamp = _stamp(t)
    m.transform.translation.x, m.transform.translation.y, m.transform.translation.z = x, y, z
    q = _q(yaw); m.transform.rotation.x, m.transform.rotation.y, m.transform.rotation.z, m.transform.rotation.w = q; return m
def _stamp(t): ns = int((_rr_epoch() + t) * 1e9); return RR_msgs.TimeMsg(sec=ns // 10**9, nanosec=ns % 10**9)

# ------------------------------------------------------------------ geometry
class Geo:
    def __init__(self, W):
        segs = [tuple(s) for s in W.get("walls", [])]
        self.nwall = len(segs)
        for b in W.get("boxes", []): segs += [tuple(s) for s in _rect(*b)]
        self.circles = [tuple(c[:3]) for c in W.get("cylinders", [])]
        S = np.array(segs, dtype=float) if segs else np.zeros((0, 4)); self.S = S
        self.lines = [np.array(l, dtype=float) for l in W.get("lines", [])]
    def ray(self, ox, oy, ang, rmax, balls=(), kinds=False):
        """distances from (ox, oy) along every angle in \`ang\` (numpy), to the nearest wall, box, cylinder or ball
        (kinds=True: also what was hit, 0 wall, 1 box, 2 cylinder or ball — the camera colours it)"""
        dx, dy = np.cos(ang), np.sin(ang); best = np.full(ang.shape, np.inf); kind = np.zeros(ang.shape)
        if len(self.S):
            x1, y1, x2, y2 = self.S[:, 0][None], self.S[:, 1][None], self.S[:, 2][None], self.S[:, 3][None]
            ex, ey = x2 - x1, y2 - y1; den = dx[:, None] * ey - dy[:, None] * ex
            with np.errstate(divide="ignore", invalid="ignore"):
                t = ((x1 - ox) * ey - (y1 - oy) * ex) / den; u = ((x1 - ox) * dy[:, None] - (y1 - oy) * dx[:, None]) / den
            t = np.where((np.abs(den) > 1e-12) & (t > 0) & (u >= 0) & (u <= 1), t, np.inf); best = np.minimum(best, t.min(axis=1))
            if kinds: kind = np.where(t.argmin(axis=1) >= self.nwall, 1.0, 0.0)
        for cx, cy, r in list(self.circles) + [(b[0], b[1], b[2]) for b in balls]:
            fx, fy = ox - cx, oy - cy; bq = fx * dx + fy * dy; c = fx * fx + fy * fy - r * r; disc = bq * bq - c
            with np.errstate(invalid="ignore"): t = -bq - np.sqrt(disc)
            tt = np.where((disc >= 0) & (t > 0), t, np.inf)
            if kinds: kind = np.where(tt < best, 2.0, kind)
            best = np.minimum(best, tt)
        return (np.minimum(best, rmax * 2), kind) if kinds else np.minimum(best, rmax * 2)
    def hits(self, x, y, r):
        """is a circle of radius r at (x, y) touching a wall/box/cylinder? returns the push-out vector or None"""
        push = np.zeros(2); hit = False
        for x1, y1, x2, y2 in self.S:
            ex, ey = x2 - x1, y2 - y1; L2 = ex * ex + ey * ey or 1e-9; u = max(0.0, min(1.0, ((x - x1) * ex + (y - y1) * ey) / L2))
            px, py = x1 + u * ex, y1 + u * ey; d = math.hypot(x - px, y - py)
            if d < r: hit = True; push += (np.array([x - px, y - py]) / (d or 1e-9)) * (r - d)
        for cx, cy, cr in self.circles:
            d = math.hypot(x - cx, y - cy)
            if d < r + cr: hit = True; push += (np.array([x - cx, y - cy]) / (d or 1e-9)) * (r + cr - d)
        return push if hit else None
    def on_line(self, x, y, width=0.018):
        for P in self.lines:
            for (x1, y1), (x2, y2) in zip(P[:-1], P[1:]):
                ex, ey = x2 - x1, y2 - y1; L2 = ex * ex + ey * ey or 1e-9; u = max(0.0, min(1.0, ((x - x1) * ex + (y - y1) * ey) / L2))
                if math.hypot(x - x1 - u * ex, y - y1 - u * ey) < width: return True
        return False

# ------------------------------------------------------------------ the simulated robot (a «program» of its own)
class Sim:
    def __init__(self, world="empty", robot="burger", seed=1):
        self.W = json.loads(json.dumps(WORLDS[world] if isinstance(world, str) else world)); self.R = json.loads(json.dumps(ROBOTS[robot] if isinstance(robot, str) else robot))
        self.geo = Geo(self.W); self.rng = random.Random(seed)
        x, y, th = self.W.get("start", [1, 1, 0]); self.x, self.y, self.th = float(x), float(y), float(th)
        self.ox, self.oy, self.oth = self.x, self.y, self.th       # odometry's belief (drifts)
        self.v = self.w = 0.0; self.cv = self.cw = 0.0; self.vy = self.cvy = 0.0; self.mec = self.R.get("kind") == "mecanum"; self.wq = [0.0] * 4; self.cmd_t = -9.0; self.bump = False
        self.wl = self.wr = 0.0; self.gbias = 0.0; self.balls = [list(b) for b in self.W.get("balls", [])]
        self.truth_path = []; self.odom_path = []; self.scan = None; self.urdf = urdf(self.R); self.dt = 0.005
        with RR.process("robo_sim"):
            self.n = RR_msgs.Node("robo_sim")
            n = self.n; L, I, S = self.R["lidar"], self.R["imu"], self.R["sonar"]
            self.p_odom = n.create_publisher(RR_msgs.Odometry, "/odom", 10); self.p_gt = n.create_publisher(RR_msgs.Odometry, "/ground_truth/odom", 10)
            self.p_tf = n.create_publisher(RR_msgs.TFMessage, "/tf", 100)
            self.p_tfs = n.create_publisher(RR_msgs.TFMessage, "/tf_static", QoSProfile(depth=1, durability=DurabilityPolicy.TRANSIENT_LOCAL))
            self.p_scan = n.create_publisher(RR_msgs.LaserScan, "/scan", QoSProfile(depth=5, reliability=ReliabilityPolicy.BEST_EFFORT))
            self.p_imu = n.create_publisher(RR_msgs.Imu, "/imu", 10); self.p_range = n.create_publisher(RR_msgs.Range, "/range", 10)
            self.p_bump = n.create_publisher(RR_msgs.STD["Bool"], "/bumper", 10); self.p_line = n.create_publisher(RR_msgs.STD["UInt8MultiArray"], "/line_sensors", 10)
            self.p_js = n.create_publisher(RR_msgs.JointState, "/joint_states", 10); self.p_clock = n.create_publisher(RR_msgs.ClockMsg, "/clock", 10)
            # Part 8 (Dec 2026): a front camera, /camera/image_raw (sensor_msgs/Image, rgb8, 160×120, 10 Hz, 62° wide), drawn by casting
            # one ray per column like an old 3D game: walls, boxes, cylinders and balls in their colours, far things smaller
            self.p_cam = n.create_publisher(RR_msgs.Image, "/camera/image_raw", 2)
            self.p_desc = n.create_publisher(RR_msgs.STD["String"], "/robot_description", QoSProfile(depth=1, durability=DurabilityPolicy.TRANSIENT_LOCAL))
            n.create_subscription(RR_msgs.Twist, "/cmd_vel", self.on_cmd, 10)
            # Part 16 (Dec 2026), like Gazebo: /reset_simulation (std_srvs/Empty) puts the robot back at the start, and
            # /sim/set_pose (PoseStamped) moves it anywhere — what reinforcement learning needs between episodes
            n.create_service(RR_msgs.EmptySrv, "/reset_simulation", self.on_reset)
            n.create_subscription(RR_msgs.PoseStamped, "/sim/set_pose", self.on_set_pose, 10)
            n.create_timer(self.dt, self.physics); n.create_timer(1 / self.R["odom_rate"], self.pub_odom); n.create_timer(1 / L["rate"], self.pub_scan)
            n.create_timer(1 / I["rate"], self.pub_imu); n.create_timer(1 / S["rate"], self.pub_range); n.create_timer(0.02, self.pub_misc); n.create_timer(0.01, self.pub_clock); n.create_timer(0.1, self.pub_camera)
            for k, v in dict(wheel_separation=self.R["wheel_separation"], wheel_radius=self.R["wheel_radius"], max_linear_velocity=self.R["max_v"], max_angular_velocity=self.R["max_w"], cmd_vel_timeout=0.5).items(): n.declare_parameter(k, v)
        self.p_desc.publish(RR_msgs.STD["String"](data=self.urdf))
        st = [_tf(p, c, 0.0, *xyz, rpy[2]) for name, typ, p, c, xyz, rpy in parse_urdf(self.urdf) if typ == "fixed"]
        self.p_tfs.publish(RR_msgs.TFMessage(transforms=st))
    def teleport(self, x, y, th):
        self.x, self.y, self.th = float(x), float(y), float(th); self.ox, self.oy, self.oth = self.x, self.y, self.th; self.iyaw = self.th
        self.v = self.w = self.vy = self.cv = self.cw = self.cvy = 0.0; self.bump = False
    def on_reset(self, req, res):
        self.teleport(*self.W.get("start", [1, 1, 0])); self.balls = [list(b) for b in self.W.get("balls", [])]; return res
    def on_set_pose(self, m):
        q = m.pose.orientation; self.teleport(m.pose.position.x, m.pose.position.y, 2 * math.atan2(q.z, q.w))
    def on_cmd(self, m): self.cv, self.cw, self.cmd_t = float(m.linear.x), float(m.angular.z), RR.now(); self.cvy = float(m.linear.y) if self.mec else 0.0
    def physics(self):
        R, dt = self.R, self.dt; t = RR.now()
        if self.mec: return self.physics_mecanum(t)
        tv, tw = (self.cv, self.cw) if t - self.cmd_t <= self.n.get_parameter("cmd_vel_timeout").value else (0.0, 0.0)   # no command: stop
        tv = max(-R["max_v"], min(R["max_v"], tv)); tw = max(-R["max_w"], min(R["max_w"], tw))
        self.v += max(-R["acc_v"] * dt, min(R["acc_v"] * dt, tv - self.v)); self.w += max(-R["acc_w"] * dt, min(R["acc_w"] * dt, tw - self.w))
        # wheels: each slips a little (that's why the odometry drifts)
        b = R["wheel_separation"]; vl, vr = self.v - self.w * b / 2, self.v + self.w * b / 2; s = R["encoders"]["slip"]
        al, ar = vl * (1 + self.rng.gauss(0, s)), vr * (1 + R["encoders"].get("bias", 0.0)) * (1 + self.rng.gauss(0, s)); av, aw = (al + ar) / 2, (ar - al) / b   # + a right wheel a bit smaller than the URDF says
        nx, ny = self.x + av * math.cos(self.th) * dt, self.y + av * math.sin(self.th) * dt; push = self.geo.hits(nx, ny, R["radius"])
        if push is not None: nx, ny = nx + push[0], ny + push[1]; self.bump = True
        else: self.bump = False
        for bl in self.balls:                                   # the robot pushes balls
            d = math.hypot(bl[0] - nx, bl[1] - ny)
            if d < R["radius"] + bl[2]:
                k = (R["radius"] + bl[2] - d) / (d or 1e-9); bx, by = bl[0] + (bl[0] - nx) * k * 1.6, bl[1] + (bl[1] - ny) * k * 1.6
                if self.geo.hits(bx, by, bl[2]) is None: bl[0], bl[1] = bx, by
        self.aw = aw; self.x, self.y, self.th = nx, ny, (self.th + aw * dt + math.pi) % (2 * math.pi) - math.pi
        self.wl += vl / R["wheel_radius"] * dt; self.wr += vr / R["wheel_radius"] * dt
        # odometry integrates what the encoders said (vl, vr), not what really happened
        self.ox += self.v * math.cos(self.oth) * dt; self.oy += self.v * math.sin(self.oth) * dt; self.oth = (self.oth + self.w * dt + math.pi) % (2 * math.pi) - math.pi
        if not self.truth_path or math.hypot(self.x - self.truth_path[-1][0], self.y - self.truth_path[-1][1]) > 0.02:
            self.truth_path.append((round(self.x, 3), round(self.y, 3))); self.odom_path.append((round(self.ox, 3), round(self.oy, 3)))
            if len(self.truth_path) > 4000: del self.truth_path[:500]; del self.odom_path[:500]
    def physics_mecanum(self, t):
        """Four mecanum wheels (Part 11, ch 5): body twist → wheel speeds → each wheel slips → the real body twist."""
        R, dt = self.R, self.dt; on = t - self.cmd_t <= self.n.get_parameter("cmd_vel_timeout").value
        tv, tvy, tw = (self.cv, self.cvy, self.cw) if on else (0.0, 0.0, 0.0)
        sp = math.hypot(tv, tvy)
        if sp > R["max_v"]: tv, tvy = tv * R["max_v"] / sp, tvy * R["max_v"] / sp
        tw = max(-R["max_w"], min(R["max_w"], tw)); a = R["acc_v"] * dt
        self.v += max(-a, min(a, tv - self.v)); self.vy += max(-a, min(a, tvy - self.vy)); self.w += max(-R["acc_w"] * dt, min(R["acc_w"] * dt, tw - self.w))
        k = R["lx"] + R["ly"]; s = R["encoders"]["slip"]
        wh = [self.v - self.vy - k * self.w, self.v + self.vy + k * self.w, self.v + self.vy - k * self.w, self.v - self.vy + k * self.w]   # FL FR RL RR (m/s at the rim)
        real = [u * (1 + self.rng.gauss(0, s)) for u in wh]
        vx, vy, w = sum(real) / 4, (-real[0] + real[1] + real[2] - real[3]) / 4, (-real[0] + real[1] - real[2] + real[3]) / (4 * k)
        c, sn = math.cos(self.th), math.sin(self.th)
        nx, ny = self.x + (vx * c - vy * sn) * dt, self.y + (vx * sn + vy * c) * dt; push = self.geo.hits(nx, ny, R["radius"])
        if push is not None: nx, ny = nx + push[0], ny + push[1]; self.bump = True
        else: self.bump = False
        for bl in self.balls:
            d = math.hypot(bl[0] - nx, bl[1] - ny)
            if d < R["radius"] + bl[2]:
                kk = (R["radius"] + bl[2] - d) / (d or 1e-9); bx, by = bl[0] + (bl[0] - nx) * kk * 1.6, bl[1] + (bl[1] - ny) * kk * 1.6
                if self.geo.hits(bx, by, bl[2]) is None: bl[0], bl[1] = bx, by
        self.aw = w; self.x, self.y, self.th = nx, ny, (self.th + w * dt + math.pi) % (2 * math.pi) - math.pi
        self.wq = [q + u / R["wheel_radius"] * dt for q, u in zip(self.wq, wh)]
        oc, osn = math.cos(self.oth), math.sin(self.oth)        # odometry: what the encoders said
        self.ox += (self.v * oc - self.vy * osn) * dt; self.oy += (self.v * osn + self.vy * oc) * dt; self.oth = (self.oth + self.w * dt + math.pi) % (2 * math.pi) - math.pi
        if not self.truth_path or math.hypot(self.x - self.truth_path[-1][0], self.y - self.truth_path[-1][1]) > 0.02:
            self.truth_path.append((round(self.x, 3), round(self.y, 3))); self.odom_path.append((round(self.ox, 3), round(self.oy, 3)))
            if len(self.truth_path) > 4000: del self.truth_path[:500]; del self.odom_path[:500]
    def _odom_msg(self, frame, x, y, th):
        t = RR.now(); m = RR_msgs.Odometry(); m.header.frame_id = frame; m.header.stamp = _stamp(t); m.child_frame_id = "base_footprint"
        m.pose.pose.position.x, m.pose.pose.position.y = x, y; q = _q(th); o = m.pose.pose.orientation; o.x, o.y, o.z, o.w = q
        m.twist.twist.linear.x, m.twist.twist.linear.y, m.twist.twist.angular.z = self.v, self.vy, self.w; return m
    def pub_odom(self):
        t = RR.now(); self.p_odom.publish(self._odom_msg("odom", self.ox, self.oy, self.oth)); self.p_gt.publish(self._odom_msg("world", self.x, self.y, self.th))
        self.p_tf.publish(RR_msgs.TFMessage(transforms=[_tf("odom", "base_footprint", t, self.ox, self.oy, 0.0, self.oth)]))
        js = (RR_msgs.JointState(name=[f"wheel_{k}_joint" for k in ("front_left", "front_right", "rear_left", "rear_right")], position=list(self.wq), velocity=[]) if self.mec
              else RR_msgs.JointState(name=["wheel_left_joint", "wheel_right_joint"], position=[self.wl, self.wr], velocity=[])); js.header.stamp = _stamp(t); self.p_js.publish(js)
    def pub_scan(self):
        L = self.R["lidar"]; t = RR.now(); n = L["samples"]; ox, oy = self.x + L["x"] * math.cos(self.th), self.y + L["x"] * math.sin(self.th)
        ang = self.th + np.arange(n) * (2 * math.pi / n); r = self.geo.ray(ox, oy, ang, L["range_max"], self.balls)
        r = r + np.array([self.rng.gauss(0, L["noise"]) for _ in range(n)]); r = np.where((r < L["range_min"]) | (r > L["range_max"]), np.inf, r)
        m = RR_msgs.LaserScan(angle_min=0.0, angle_max=2 * math.pi * (n - 1) / n, angle_increment=2 * math.pi / n, time_increment=1 / L["rate"] / n, scan_time=1 / L["rate"],
                              range_min=L["range_min"], range_max=L["range_max"], ranges=[float(v) for v in r], intensities=[])
        m.header.frame_id = L["frame"]; m.header.stamp = _stamp(t); self.scan = m; self.p_scan.publish(m)
    def pub_imu(self):
        I = self.R["imu"]; t = RR.now(); self.gbias += self.rng.gauss(0, I["gyro_bias_walk"]); m = RR_msgs.Imu(); m.header.frame_id = I["frame"]; m.header.stamp = _stamp(t)
        # Part 13 (Dec 2026): the gyro measures the body's real turn rate (wheel slip included) + a slowly wandering bias,
        # and the orientation is that gyro integrated (a 6-axis IMU has no compass), so it drifts slowly
        gz = getattr(self, "aw", self.w) + self.gbias + self.rng.gauss(0, I["gyro_noise"]); m.angular_velocity.z = gz
        self.iyaw = getattr(self, "iyaw", self.th) + gz / I["rate"]
        q = _q(self.iyaw); o = m.orientation; o.x, o.y, o.z, o.w = q
        m.linear_acceleration.z = 9.81 + self.rng.gauss(0, I["acc_noise"])
        m.linear_acceleration.x = self.rng.gauss(0, I["acc_noise"]); self.p_imu.publish(m)
    def pub_range(self):
        S = self.R["sonar"]; t = RR.now(); ox, oy = self.x + S["x"] * math.cos(self.th), self.y + S["x"] * math.sin(self.th)
        ang = self.th + np.linspace(-S["fov"] / 2, S["fov"] / 2, 9); d = float(self.geo.ray(ox, oy, ang, S["range_max"], self.balls).min()) + self.rng.gauss(0, S["noise"])
        m = RR_msgs.Range(radiation_type=0, field_of_view=S["fov"], min_range=0.02, max_range=S["range_max"], range=min(d, S["range_max"] + 0.01)); m.header.frame_id = S["frame"]; m.header.stamp = _stamp(t)
        self.p_range.publish(m)
    def pub_misc(self):
        self.p_bump.publish(RR_msgs.STD["Bool"](data=self.bump)); L = self.R["line"]; c, s = math.cos(self.th), math.sin(self.th)
        pts = [(self.x + L["x"] * c - k * L["spacing"] * s, self.y + L["x"] * s + k * L["spacing"] * c) for k in (1, 0, -1)]   # left, middle, right
        self.p_line.publish(RR_msgs.STD["UInt8MultiArray"](data=[1 if self.geo.on_line(px, py) else 0 for px, py in pts]))
    def render(self, W=160, H=120, fov=1.08, hc=0.10):
        """the camera picture as a numpy array (H, W, 3): one ray per column; things stand on the floor, nearer = taller"""
        img = np.empty((H, W, 3), np.uint8); img[: H // 2] = (205, 222, 240); img[H // 2:] = (150, 150, 140)        # sky-ish wall far away / floor
        rows = np.arange(H)[:, None]; img[H // 2:] = np.clip(150 - (rows[H // 2:] - H // 2) * 0.6, 90, 160).astype(np.uint8)[..., None].repeat(3, 2)
        f = (W / 2) / math.tan(fov / 2); cx = self.x + 0.09 * math.cos(self.th); cy_ = self.y + 0.09 * math.sin(self.th)
        cols = np.arange(W); ang = self.th + np.arctan((W / 2 - cols - 0.5) / f)
        d, kind = self.geo.ray(cx, cy_, ang, 20.0, (), kinds=True)
        perp = d * np.cos(ang - self.th)                                   # no fish-eye
        HT = {0: 0.5, 1: 0.3, 2: 0.4}; COL = {0: (226, 226, 230), 1: (176, 120, 70), 2: (70, 120, 200)}
        def column(c, dist, h, colr):
            top = int(H / 2 - f * (h - hc) / dist); bot = int(H / 2 + f * hc / dist)
            shade = max(0.45, 1 - dist / 9); img[max(0, top):max(0, min(H, bot)), c] = [int(v * shade) for v in colr]
        for c in range(W):
            if np.isfinite(perp[c]) and perp[c] < 19: column(c, perp[c], HT[int(kind[c])], COL[int(kind[c])])
        for bx, by, br, *rest in self.balls:                               # balls: a disc on the floor, in front of what's behind
            dx, dy = bx - cx, by - cy_; ahead = dx * math.cos(self.th) + dy * math.sin(self.th)
            if ahead < 0.05: continue
            side = -dx * math.sin(self.th) + dy * math.cos(self.th)
            u = W / 2 - f * side / ahead; v = H / 2 + f * (hc - br) / ahead; rad = f * br / ahead
            if u + rad < 0 or u - rad >= W: continue
            yy, xx = np.ogrid[:H, :W]; m = (xx + 0.5 - u) ** 2 + (yy + 0.5 - v) ** 2 <= rad * rad
            m &= (np.where(np.isfinite(perp), perp, 99)[None, :] > ahead)     # hidden behind a nearer wall
            hexc = (rest[0] if rest else "#FF8A1F").lstrip("#"); img[m] = [int(hexc[i:i + 2], 16) for i in (0, 2, 4)]
        return img
    def pub_camera(self):
        img = self.render(); m = RR_msgs.Image(height=img.shape[0], width=img.shape[1], encoding="rgb8", is_bigendian=0, step=img.shape[1] * 3, data=img.tobytes())
        m.header.frame_id = "camera_link"; m.header.stamp = _stamp(RR.now()); self.p_cam.publish(m)
    def pub_clock(self): self.p_clock.publish(RR_msgs.ClockMsg(clock=_stamp(RR.now())))
    def state(self):
        return dict(t=round(RR.now(), 3), truth=[round(self.x, 4), round(self.y, 4), round(self.th, 4)], odom=[round(self.ox, 4), round(self.oy, 4), round(self.oth, 4)],
                    v=round(self.v, 3), vy=round(self.vy, 3), w=round(self.w, 3), bump=self.bump, balls=[[round(b[0], 3), round(b[1], 3), b[2], b[3] if len(b) > 3 else "#FF8A1F"] for b in self.balls],
                    scan=None if self.scan is None else dict(a0=self.scan.angle_min, da=self.scan.angle_increment, r=[round(v, 3) if v != float("inf") else -1 for v in self.scan.ranges]))

# ------------------------------------------------------------------ the page connection (Robo Sim's worker hooks)
def _js():
    try:
        import js; return js
    except Exception: return None
class _Page:
    """frames → the page (js._simframe), commands ← the page (js._simpoll), wall-clock pacing (js._simwait)"""
    def __init__(self): self.js = _js(); self.wall0 = _real_time(); self.sim0 = 0.0; self.rtf = 1.0; self.paused = False; self.step_to = None; self.last_frame = 0.0; self.stop = False
    def wall(self): return _real_time()
    def poll(self):
        if not self.js or not hasattr(self.js, "_simpoll"): return []
        out = []
        for _ in range(20):
            s = self.js._simpoll()
            if s is None or s == "": break
            try: out.append(json.loads(str(s)))
            except Exception: pass
        return out
    def wait(self, ms):
        if self.js and hasattr(self.js, "_simwait"): self.js._simwait(max(0, int(ms)))
        else: _real_sleep(ms / 1000)
    def frame(self, data):
        if self.js and hasattr(self.js, "_simframe"): self.js._simframe(json.dumps(data))
    def term(self, text):
        if self.js and hasattr(self.js, "_simterm"): self.js._simterm(str(text))
        else: print(text, end="")
_real_time = lambda: _rr._g['_REAL']['time'](); _real_sleep = lambda s: _rr._g['_REAL']['sleep'](s)   # the wall clock, not the simulated one

# ------------------------------------------------------------------ graph, topic stats, plots, markers (what RViz / rqt see)
class _Watch:
    def __init__(self, sim):
        self.sim = sim; self.hz = {}; self.plots = {}; self.markers = {}; self.paths = {}; self.maps = {}
        self.img_topic = None; self.img = None; self.img_sub = None; self.img_sent = 0.0      # rqt_image_view (Part 8, Dec 2026)
        with RR.process("_rviz"):
            self.n = RR_msgs.Node("rviz2")
        self.subs = {}
    def graph(self):
        K = _rr._K_ref(); nodes = {}; topics = {}
        for nd in K.nodes:
            if not nd._alive() or nd._name.startswith("_") or nd._proc in ("_rviz", "_cli"): continue
            nodes.setdefault(nd._name, nd._proc)
        for p in K.pubs:
            if p.alive and p.node._alive() and p.node._proc not in ("_rviz", "_cli"): topics.setdefault(p.topic, {"pub": set(), "sub": set(), "type": p.mtype.__module__.split(".")[0] + "/msg/" + p.mtype.__name__})["pub"].add(p.node._name)
        for s in K.subs:
            if s.alive and s.node._alive() and s.node._proc not in ("_rviz", "_cli"): topics.setdefault(s.topic, {"pub": set(), "sub": set(), "type": s.mtype.__module__.split(".")[0] + "/msg/" + s.mtype.__name__})["sub"].add(s.node._name)
        return dict(nodes=sorted(nodes), topics={k: dict(pub=sorted(v["pub"]), sub=sorted(v["sub"]), type=v["type"]) for k, v in sorted(topics.items())})
    def follow(self, topic):          # RViz displays: subscribe once to markers / paths / maps the user publishes
        if topic in self.subs: return
        K = _rr._K_ref(); p = next((p for p in K.pubs if p.topic == topic and p.alive), None)
        if p is None: return
        name = p.mtype.__name__
        if name == "Marker": cb = lambda m, t=topic: self.markers.__setitem__((t, m.ns, m.id), m)
        elif name == "MarkerArray": cb = lambda ma, t=topic: [self.markers.__setitem__((t, m.ns, m.id), m) for m in ma.markers]
        elif name == "Path": cb = lambda m, t=topic: self.paths.__setitem__(t, m)
        elif name == "OccupancyGrid": cb = lambda m, t=topic: self.maps.__setitem__(t, m)
        else: return
        self.subs[topic] = self.n.create_subscription(p.mtype, topic, cb, QoSProfile(depth=10, durability=DurabilityPolicy.TRANSIENT_LOCAL if name == "OccupancyGrid" else DurabilityPolicy.VOLATILE))
    def plot(self, spec):             # "/odom.twist.twist.linear.x"
        if spec in self.plots: return
        topic, _, field = spec.partition(".")
        K = _rr._K_ref(); p = next((p for p in K.pubs if p.topic == topic and p.alive), None)
        if p is None: self.plots[spec] = None; return
        buf = []; self.plots[spec] = buf
        def cb(m, buf=buf, field=field):
            v = m
            for k in field.split("."):
                if not k: continue
                v = v[int(k)] if k.isdigit() else getattr(v, k)
            try: buf.append((round(RR.now(), 3), float(v)))
            except Exception: pass
            del buf[:-400]
        self.n.create_subscription(p.mtype, topic, cb, 10)
    def image(self, topic):           # the page's 📷 tab: one Image topic at a time («» = off)
        if topic == self.img_topic: return
        if self.img_sub is not None:
            try: self.n.destroy_subscription(self.img_sub)
            except Exception: pass
        self.img_sub = None; self.img = None; self.img_topic = topic or None
        if topic: self.img_sub = self.n.create_subscription(RR_msgs.Image, topic, lambda m: setattr(self, "img", m), 2)
    def extras(self):
        K = _rr._K_ref()
        for p in K.pubs:
            if p.alive and p.mtype.__name__ in ("Marker", "MarkerArray", "Path", "OccupancyGrid") and p.node._proc not in ("_rviz", "_cli", "robo_sim"): self.follow(p.topic)
        mk = []
        for (t, ns, i), m in list(self.markers.items()):
            if m.action == 2: self.markers.pop((t, ns, i), None); continue
            mk.append(dict(type=m.type, frame=m.header.frame_id, x=m.pose.position.x, y=m.pose.position.y, sx=m.scale.x, sy=m.scale.y, color=[m.color.r, m.color.g, m.color.b, m.color.a],
                           pts=[[p.x, p.y] for p in m.points][:500], text=m.text))
        paths = [dict(frame=m.header.frame_id, pts=[[ps.pose.position.x, ps.pose.position.y] for ps in m.poses][-1000:]) for m in self.paths.values()]
        maps = []
        for t, m in self.maps.items():
            if not getattr(m, "_sent", False):
                maps.append(dict(topic=t, frame=m.header.frame_id, res=m.info.resolution, w=m.info.width, h=m.info.height, ox=m.info.origin.position.x, oy=m.info.origin.position.y, data=list(m.data)))
                m._sent = True
        plots = {k: v[-200:] for k, v in self.plots.items() if v}
        out = dict(markers=mk, paths=paths, maps=maps, plots=plots, images=sorted({p.topic for p in K.pubs if p.alive and p.mtype.__name__ == "Image"}))
        m = self.img; now = _real_time()
        if m is not None and now - self.img_sent > 0.2 and m.encoding in ("rgb8", "bgr8", "mono8"):    # 5 pictures a second is plenty for the eye
            import base64; self.img_sent = now
            out["image"] = dict(topic=self.img_topic, w=m.width, h=m.height, enc=m.encoding, data=base64.b64encode(bytes(m.data)).decode())
        return out

# ------------------------------------------------------------------ \`ros2\` on the page's terminal
class CLI:
    def __init__(self, page, watch):
        self.page = page; self.watch = watch; self.echo = None; self.hz = None; self.bag = None
        with RR.process("_cli"):
            self.n = RR_msgs.Node("ros2cli")
    def out(self, s): self.page.term(s if s.endswith("\\n") else s + "\\n")
    def stop_streams(self):
        for k in ("echo", "hz"):
            s = getattr(self, k)
            if s: self.n.destroy_subscription(s[0]); setattr(self, k, None)
    def _type(self, topic):
        K = _rr._K_ref(); return next((p.mtype for p in K.pubs + K.subs if p.topic == topic and p.alive), None)
    def run(self, line):
        line = line.strip()
        if not line: return
        if line in ("^C", "ctrl+c"): self.stop_streams(); self.out("^C"); return
        self.stop_streams()
        a = line.split()
        if a[0] != "ros2": self.out(f"{a[0]}: الأوامر هنا أوامر ros2 بس (جرّب: ros2 topic list)"); return
        K = _rr._K_ref(); a = a[1:] or ["--help"]; cmd, rest = a[0], a[1:]
        try:
            if cmd == "topic": self.topic(rest)
            elif cmd == "node": self.node(rest)
            elif cmd == "service": self.service(rest)
            elif cmd == "action": self.out("\\n".join(sorted({s.name for s in _rr._ACTION_SERVERS if s.node._alive()})) or "(no actions)")
            elif cmd == "param": self.param(rest)
            elif cmd == "interface": self.interface(rest)
            elif cmd == "bag": self.bagc(rest)
            elif cmd in ("doctor", "--help", "-h"): self.out("ros2 topic list|echo|hz|info|pub|type · ros2 node list|info · ros2 service list|call · ros2 param list|get|set · ros2 interface show · ros2 bag record|info|play · Ctrl+C")
            else: self.out(f"ros2: الأمر «{cmd}» مش موجود في روبو سيم")
        except Exception as e: self.out(f"error: {e}")
    def topic(self, a):
        K = _rr._K_ref(); sub = a[0] if a else "list"
        names = sorted({e.topic for e in K.pubs + K.subs if e.alive and e.node._alive() and e.node._proc not in ("_cli",)})
        if sub == "list":
            for t in names:
                ty = self._type(t); self.out(t + (f" [{ty.__module__.split('.')[0]}/msg/{ty.__name__}]" if "-t" in a and ty else ""))
        elif sub == "type": ty = self._type(a[1]); self.out(f"{ty.__module__.split('.')[0]}/msg/{ty.__name__}" if ty else "Unknown topic")
        elif sub == "info":
            t = a[1]; ty = self._type(t); pubs = [p for p in K.pubs if p.topic == t and p.alive]; subs = [s for s in K.subs if s.topic == t and s.alive and s.node._proc != "_cli"]
            self.out(f"Type: {ty.__module__.split('.')[0]}/msg/{ty.__name__}\\nPublisher count: {len(pubs)}\\nSubscription count: {len(subs)}" if ty else "Unknown topic")
            if "-v" in a:
                for e, kind in [(p, "PUBLISHER") for p in pubs] + [(s, "SUBSCRIPTION") for s in subs]:
                    self.out(f"\\nNode name: {e.node._name}\\nEndpoint type: {kind}\\nQoS profile:\\n  Reliability: {e.qos.reliability.name}\\n  History (Depth): KEEP_LAST ({e.qos.depth})\\n  Durability: {e.qos.durability.name}")
        elif sub == "echo":
            t = a[1]; ty = self._type(t)
            if not ty: self.out("WARNING: topic [" + t + "] does not appear to be published yet"); return
            field = a[a.index("--field") + 1] if "--field" in a else None; once = "--once" in a; state = {"n": 0, "last": -1.0}
            def cb(m):
                if RR.now() - state["last"] < 0.2 and not once: return           # at most 5 per second on the page
                state["last"] = RR.now(); v = m
                if field:
                    for k in field.split("."): v = getattr(v, k)
                self.out(_yaml(v) + "\\n---"); state["n"] += 1
                if once: self.stop_streams()
            self.echo = (self.n.create_subscription(ty, t, cb, QoSProfile(depth=10, reliability=ReliabilityPolicy.BEST_EFFORT)),)
        elif sub == "hz":
            t = a[1]; ty = self._type(t); st = {"ts": [], "last": RR.now()}
            def cb(m):
                st["ts"].append(RR.now()); st["ts"] = st["ts"][-200:]
                if RR.now() - st["last"] > 1.0 and len(st["ts"]) > 2:
                    st["last"] = RR.now(); d = np.diff(st["ts"]); self.out(f"average rate: {1 / d.mean():.3f}\\n\\tmin: {d.min():.3f}s max: {d.max():.3f}s std dev: {d.std():.5f}s window: {len(st['ts'])}")
            self.hz = (self.n.create_subscription(ty, t, cb, QoSProfile(depth=10, reliability=ReliabilityPolicy.BEST_EFFORT)),)
        elif sub == "pub":
            t = a[1]; tname = a[2]; body = " ".join(a[3:]).replace("--once", "").strip().strip("'\\""); pkg, _, cls = tname.split("/")
            ty = getattr(sys.modules[pkg + ".msg"], cls); m = ty(); _fill(m, _parse_yaml(body)); once = "--once" in a or "-1" in a
            p = self.n.create_publisher(ty, t, 10)
            if once: self.n.create_timer(0.35, lambda: (p.publish(m), self.out(f"publisher: beginning loop\\npublishing #1: {_short(m)}")) and None).__setattr__("_once", True)
            else:
                cnt = {"n": 0}; rate = float(a[a.index("-r") + 1]) if "-r" in a else 1.0
                def tick(): p.publish(m); cnt["n"] += 1; (cnt["n"] <= 3) and self.out(f"publishing #{cnt['n']}: {_short(m)}")
                tm = self.n.create_timer(1 / rate, tick); self.echo = (_FakeSub(tm),)
                self.out("publisher: beginning loop (Ctrl+C يوقّفه)")
        else: self.out(f"ros2 topic {sub}: مش موجود هنا")
    def node(self, a):
        K = _rr._K_ref(); sub = a[0] if a else "list"; nodes = [n for n in K.nodes if n._alive() and n._proc not in ("_cli", "_rviz")]
        if sub == "list":
            for n in sorted({"/" + n._name for n in nodes}): self.out(n)
        elif sub == "info":
            name = a[1].lstrip("/"); nd = next((n for n in nodes if n._name == name), None)
            if not nd: self.out("Unable to find node"); return
            self.out("/" + name + "\\n  Subscribers:")
            for e in nd._ents:
                if isinstance(e, RR_msgs.Subscription) and e.alive: self.out(f"    {e.topic}: {e.mtype.__module__.split('.')[0]}/msg/{e.mtype.__name__}")
            self.out("  Publishers:")
            for p in K.pubs:
                if p.node is nd and p.alive: self.out(f"    {p.topic}: {p.mtype.__module__.split('.')[0]}/msg/{p.mtype.__name__}")
            self.out("  Service Servers:")
            for e in nd._ents:
                if isinstance(e, RR_msgs.Service) and e.alive: self.out(f"    {e.name}: {e.stype.__module__.split('.')[0]}/srv/{e.stype.__name__}")
    def service(self, a):
        K = _rr._K_ref(); sub = a[0] if a else "list"
        if sub == "list":
            for s in sorted({s.name for s in K.srvs if s.alive and s.node._alive()}): self.out(s)
        elif sub == "call":
            name, tname = a[1], a[2]; body = " ".join(a[3:]).strip("'\\""); pkg, _, cls = tname.split("/"); st = getattr(sys.modules[pkg + ".srv"], cls)
            req = st.Request(); _fill(req, _parse_yaml(body)); cli = self.n.create_client(st, name)
            self.out(f"requester: making request: {_short(req)}")
            def go():
                f = cli.call_async(req); f.add_done_callback(lambda fu: self.out("response:\\n" + _short(fu.result())))
            self.n.create_timer(0.35, lambda: (go(), None) and None)._once = True
    def param(self, a):
        K = _rr._K_ref(); sub = a[0] if a else "list"; nodes = [n for n in K.nodes if n._alive() and n._proc not in ("_cli", "_rviz")]
        if sub == "list":
            for n in nodes:
                if n._params: self.out("/" + n._name + ":\\n" + "\\n".join("  " + k for k in sorted(n._params)))
        elif sub in ("get", "set"):
            nd = next((n for n in nodes if n._name == a[1].lstrip("/")), None)
            if not nd: self.out("Node not found"); return
            if sub == "get": self.out(f"Parameter value is: {nd._params.get(a[2])}")
            else:
                v = a[3]; v = float(v) if re.fullmatch(r"-?\\d+\\.\\d*", v) else int(v) if re.fullmatch(r"-?\\d+", v) else v == "true" if v in ("true", "false") else v
                nd._params[a[2]] = v; self.out("Set parameter successful")
    def interface(self, a):
        if len(a) < 2 or a[0] != "show": self.out("ros2 interface show <pkg/msg/Type>"); return
        pkg, kind, cls = a[1].split("/"); t = getattr(sys.modules.get(pkg + "." + kind), cls, None)
        if t is None: self.out("Unknown interface"); return
        if kind == "msg": self.out(_iface(t))
        elif kind == "srv": self.out(_iface(t.Request) + "\\n---\\n" + _iface(t.Response))
        else: self.out(_iface(t.Goal) + "\\n---\\n" + _iface(t.Result) + "\\n---\\n" + _iface(t.Feedback))
    def bagc(self, a):
        sub = a[0] if a else "info"
        if sub == "record":
            uri = a[a.index("-o") + 1] if "-o" in a else "rosbag2_" + str(int(RR.now())); tops = [x for x in a[1:] if x.startswith("/")]
            if "-a" in a: tops = sorted({p.topic for p in _rr._K_ref().pubs if p.alive and p.node._proc not in ("_cli", "_rviz")})
            self.bag = (RR.bag_record(uri, tops), uri); self.echo = (_FakeSub(None, stop=lambda: (self.bag[0].stop(), self.out(f"[rosbag2_recorder]: Recording stopped → {uri}"))),)
            self.out(f"[rosbag2_recorder]: Recording to '{uri}'… {', '.join(tops)} (Ctrl+C يوقّف)")
        elif sub == "info":
            r = RR_msgs.SequentialReader(); r.open(RR_msgs.StorageOptions(uri=a[1]), RR_msgs.ConverterOptions())
            cnt = {}
            for t, _, _ in r.rows: cnt[t] = cnt.get(t, 0) + 1
            dur = (r.rows[-1][2] - r.rows[0][2]) / 1e9 if r.rows else 0
            self.out(f"Files: {a[1]}\\nDuration: {dur:.3f}s\\nMessages: {len(r.rows)}\\nTopic information:\\n" + "\\n".join(f"  Topic: {t} | Type: {r.topics[t]} | Count: {c}" for t, c in cnt.items()))
        elif sub == "play": RR.bag_play(a[1], rate=float(a[a.index("-r") + 1]) if "-r" in a else 1.0, delay=float(a[a.index("--delay") + 1]) if "--delay" in a else 0.0); self.out("[rosbag2_player]: Playing " + a[1])
class _FakeSub:
    def __init__(self, timer, stop=None): self.timer = timer; self._stop = stop; self.alive = True
    def destroy(self):
        if self.timer: self.timer.cancel()
        if self._stop: self._stop()

def _yaml(v, ind=""):
    if isinstance(v, RR_msgs._Msg):
        out = []
        for k in v._f:
            x = getattr(v, k)
            if isinstance(x, RR_msgs._Msg): out.append(f"{ind}{k}:\\n" + _yaml(x, ind + "  "))
            elif isinstance(x, (list, tuple)):
                if len(x) > 12: out.append(f"{ind}{k}: [{', '.join(_fmt(i) for i in x[:12])}, … ({len(x)} items)]")
                else: out.append(f"{ind}{k}: [{', '.join(_fmt(i) for i in x)}]")
            elif isinstance(x, (bytes, bytearray)): out.append(f"{ind}{k}: <{len(x)} bytes>")
            else: out.append(f"{ind}{k}: {_fmt(x)}")
        return "\\n".join(out)
    return ind + _fmt(v)
def _fmt(x): return ("%.6g" % x) if isinstance(x, float) else repr(x) if isinstance(x, str) else str(x)
def _short(m): return m.__class__.__module__.split(".")[0] + "." + m.__class__.__name__ + "(" + ", ".join(f"{k}={_short(getattr(m, k)) if isinstance(getattr(m, k), RR_msgs._Msg) else _fmt(getattr(m, k))}" for k in m._f) + ")"
_ARR = {"ranges": "float32[]", "intensities": "float32[]", "covariance": "float64[36]", "orientation_covariance": "float64[9]", "angular_velocity_covariance": "float64[9]",
        "linear_acceleration_covariance": "float64[9]", "name": "string[]", "position": "float64[]", "velocity": "float64[]", "effort": "float64[]",
        "points": "geometry_msgs/Point[]", "colors": "std_msgs/ColorRGBA[]", "poses": "geometry_msgs/PoseStamped[]", "markers": "visualization_msgs/Marker[]",
        "transforms": "geometry_msgs/TransformStamped[]", "OccupancyGrid.data": "int8[]", "UInt8MultiArray.data": "uint8[]", "Float64MultiArray.data": "float64[]",
        "Int32MultiArray.data": "int32[]", "cell_voltage": "float32[]", "cell_temperature": "float32[]"}
def _iface(t):
    out = []
    for k, d in t._f.items():
        v = d() if callable(d) else d
        if d is list or isinstance(v, list):                   # arrays: the element type by the field's name (as in the real .msg files)
            out.append(_ARR.get(t.__name__ + "." + k, _ARR.get(k, "float64[]")) + " " + k); continue
        ty = type(v).__name__ if not isinstance(d, type) else d.__module__.split(".")[0] + "/" + d.__name__
        out.append({"float": "float64", "int": "int64", "str": "string", "bool": "bool", "NoneType": "-"}.get(ty, ty) + " " + k)
    return "\\n".join(out)
def _parse_yaml(s):
    """the inline YAML ros2 accepts: {linear: {x: 0.2}, angular: {z: 0.5}}"""
    s = s.strip()
    if not s: return {}
    j = re.sub(r"([A-Za-z_]\\w*)\\s*:", r'"\\1":', s); j = j.replace("'", '"')
    try: return json.loads(j)
    except Exception:
        t = re.fullmatch(r"\\{?\\s*data\\s*:\\s*(.*?)\\s*\\}?", s, re.S)    # std_msgs/String: "data: لف يمين 45" بكلام عادي
        if t: return {"data": t.group(1).strip("'\\"")}
        raise ValueError("مش فاهم الرسالة: " + s)
def _fill(m, d):
    for k, v in d.items():
        cur = getattr(m, k)
        if isinstance(v, dict): _fill(cur, v)
        else: setattr(m, k, type(cur)(v) if isinstance(cur, (int, float)) and not isinstance(cur, bool) and isinstance(v, (int, float)) else v)

# ------------------------------------------------------------------ launch: the world, the robot, the user's programs, in real time
STATE = types.SimpleNamespace(sim=None, page=None)
def launch(files, world="empty", robot="burger", rtf=1.0, seconds=None):
    """files: {"name.py": "code", …}, run as separate programs (like \`ros2 run\` in separate terminals)."""
    import rclpy
    K = _rr._K_ref(); K.sim = True; rclpy.init(); page = _Page(); page.rtf = rtf; STATE.page = page
    sim = Sim(world, robot); STATE.sim = sim; watch = _Watch(sim); cli = CLI(page, watch)
    page.frame(dict(kind="world", world=sim.W, robot=sim.R, urdf=sim.urdf))
    w0 = page.wall(); s0 = RR.now(); last = [w0]
    def pace(to):
        nonlocal w0, s0
        while True:
            for c in page.poll(): _command(c, page, sim, cli, watch)
            if page.stop: raise KeyboardInterrupt()
            now = page.wall()
            if now - last[0] > 1 / 25: last[0] = now; _frame(page, sim, watch)
            if page.paused and not (page.step_to and to <= page.step_to):
                page.wait(30); w0 = page.wall(); s0 = to; continue
            due = w0 + (to - s0) / max(1e-3, page.rtf)
            if now >= due - 0.0005: return
            page.wait(min(30, (due - now) * 1000))
    K.pace = pace
    for name, code in files.items():                      # every file = one program
        with RR.process(name.rsplit(".", 1)[0]):
            g = {"__name__": "__main__", "__file__": name}
            try: exec(compile(code, name, "exec"), g)
            except _rr._Detach: pass
    end = RR.now() + (seconds if seconds else 1e9)
    try:
        while RR.now() < end: K.advance(RR.now() + 0.05)
    except KeyboardInterrupt: pass
    finally:
        K.pace = None; K.sim = False; _frame(page, sim, watch)
def _frame(page, sim, watch):
    d = sim.state(); d.update(kind="frame", graph=watch.graph()); d.update(watch.extras()); d["odom_path"] = sim.odom_path[-600:]; d["truth_path"] = sim.truth_path[-600:]
    d["paused"] = page.paused; d["rtf"] = page.rtf; page.frame(d)
def _command(c, page, sim, cli, watch):
    op = c.get("op")
    if op == "pause": page.paused = True
    elif op == "resume": page.paused = False; page.step_to = None
    elif op == "step": page.paused = True; page.step_to = RR.now() + float(c.get("dt", 0.1))
    elif op == "rtf": page.rtf = max(0.05, min(10.0, float(c.get("v", 1.0))))
    elif op == "stop": page.stop = True
    elif op == "cli": cli.run(c.get("line", ""))
    elif op == "plot": watch.plot(c.get("spec", ""))
    elif op == "image": watch.image(c.get("topic", ""))
    elif op == "teleport": sim.x, sim.y, sim.th = float(c["x"]), float(c["y"]), float(c.get("th", sim.th))
    elif op == "goal":                                   # RViz's «2D Goal Pose» tool: a PoseStamped on /goal_pose, like rviz2 (Dec 2026)
        if not hasattr(sim, "_goalp"):
            with RR.process("rviz2"):
                n = RR_msgs.Node("rviz2")
            sim._goalp = n.create_publisher(RR_msgs.PoseStamped, "/goal_pose", 10)
        m = RR_msgs.PoseStamped(); m.header.frame_id = c.get("frame", "map"); m.header.stamp = _stamp(RR.now())
        m.pose.position.x = float(c["x"]); m.pose.position.y = float(c["y"]); th = float(c.get("th", 0.0))
        m.pose.orientation.z = math.sin(th / 2); m.pose.orientation.w = math.cos(th / 2); sim._goalp.publish(m)
    elif op == "key":                                    # the page's teleop pad publishes /cmd_vel like teleop_twist_keyboard
        if not hasattr(sim, "_teleop"):
            with RR.process("teleop_twist_keyboard"):
                n = RR_msgs.Node("teleop_twist_keyboard")
            sim._teleop = n.create_publisher(RR_msgs.Twist, "/cmd_vel", 10)
        t = RR_msgs.Twist(); t.linear.x = float(c.get("v", 0)); t.angular.z = float(c.get("w", 0)); sim._teleop.publish(t)

class _NS:                                   # robo_ros's insides (Node, the message classes, …)
    def __getattr__(self, k): return _rr._g[k]
RR_msgs = _NS()
def _rr_epoch(): return _rr.EPOCH
`,A=`# «روبو جيم»: the part of pygame kids use, for Robo Python (Youssef's roadmap, Dec 2026).
# The program is real pygame code (import pygame, a game loop, events, draw, Rect, Clock), so what a kid writes here runs
# with the real pygame on a computer too. Python runs in a worker with no screen: every drawing is a small op that
# display.flip() sends to the page (py-worker.js → python.js), which draws them on a canvas; the keys and the mouse come
# back through a SharedArrayBuffer. A Surface lives on the page as a canvas of its own, known by its number.
import js, json, time as _t, math, types as _types

_ops = []                      # drawings since the last flip
_sid = [0]                     # the next Surface number (0 = the screen)
_screen = [None]
_state = {"init": False, "last": 0.0, "t0": _t.time(), "keys": set(), "queue": [], "mods": 0, "cap": "pygame window"}

# ---------- colours ----------
_NAMED = {
    "black": (0, 0, 0), "white": (255, 255, 255), "red": (255, 0, 0), "green": (0, 255, 0), "blue": (0, 0, 255),
    "yellow": (255, 255, 0), "cyan": (0, 255, 255), "magenta": (255, 0, 255), "orange": (255, 165, 0), "purple": (160, 32, 240),
    "pink": (255, 192, 203), "gray": (190, 190, 190), "grey": (190, 190, 190), "brown": (165, 42, 42), "darkgreen": (0, 100, 0),
    "darkblue": (0, 0, 139), "darkred": (139, 0, 0), "skyblue": (135, 206, 235), "gold": (255, 215, 0), "navy": (0, 0, 128),
    "lightblue": (173, 216, 230), "lightgreen": (144, 238, 144), "lightgray": (211, 211, 211), "darkgray": (169, 169, 169),
    "lime": (0, 255, 0), "aqua": (0, 255, 255), "fuchsia": (255, 0, 255), "violet": (238, 130, 238), "indigo": (75, 0, 130), "teal": (0, 128, 128),
    "olive": (128, 128, 0), "maroon": (176, 48, 96), "silver": (192, 192, 192), "coral": (255, 127, 80), "salmon": (250, 128, 114),
    "turquoise": (64, 224, 208), "beige": (245, 245, 220), "khaki": (240, 230, 140), "crimson": (220, 20, 60), "tomato": (255, 99, 71),
    "chocolate": (210, 105, 30), "darkorange": (255, 140, 0), "forestgreen": (34, 139, 34), "hotpink": (255, 105, 180), "lavender": (230, 230, 250),
    "ivory": (255, 255, 240), "tan": (210, 180, 140), "plum": (221, 160, 221), "orchid": (218, 112, 214), "steelblue": (70, 130, 180),
    "royalblue": (65, 105, 225), "deepskyblue": (0, 191, 255), "dodgerblue": (30, 144, 255), "seagreen": (46, 139, 87), "springgreen": (0, 255, 127),
    "yellowgreen": (154, 205, 50), "limegreen": (50, 205, 50), "darkviolet": (148, 0, 211), "slategray": (112, 128, 144), "midnightblue": (25, 25, 112),
    "wheat": (245, 222, 179), "snow": (255, 250, 250), "darkcyan": (0, 139, 139), "lightyellow": (255, 255, 224), "lightpink": (255, 182, 193),
}

class Color:
    def __init__(self, r, g=None, b=None, a=255):
        if g is None:
            r, g, b, a = _rgba(r)
        self.r, self.g, self.b, self.a = int(r), int(g), int(b), int(a)
    def __iter__(self): return iter((self.r, self.g, self.b, self.a))
    def __getitem__(self, i): return (self.r, self.g, self.b, self.a)[i]
    def __len__(self): return 4
    def __eq__(self, o):
        try: return tuple(self) == tuple(_rgba(o))
        except Exception: return False
    def __repr__(self): return "Color(%d, %d, %d, %d)" % tuple(self)

def _rgba(c):
    if isinstance(c, Color): return (c.r, c.g, c.b, c.a)
    if isinstance(c, str):
        s = c.strip().lower().replace(" ", "")
        if s in _NAMED: return _NAMED[s] + (255,)
        if s.startswith("#") and len(s) in (7, 9):
            v = [int(s[i:i + 2], 16) for i in range(1, len(s), 2)]
            return tuple(v) + ((255,) if len(v) == 3 else ())
        raise ValueError("invalid color name: %r" % c)
    t = tuple(int(x) for x in c)
    if len(t) == 3: return t + (255,)
    if len(t) == 4: return t
    raise ValueError("invalid color argument")

def _css(c):
    r, g, b, a = _rgba(c)
    return "rgba(%d,%d,%d,%.3f)" % (max(0, min(255, r)), max(0, min(255, g)), max(0, min(255, b)), max(0, min(255, a)) / 255)

# ---------- Rect ----------
class Rect:
    __slots__ = ("x", "y", "w", "h")
    def __init__(self, *a):
        if len(a) == 1:
            a = a[0]
            if isinstance(a, Rect): a = (a.x, a.y, a.w, a.h)
            elif hasattr(a, "rect"): r = a.rect; a = (r.x, r.y, r.w, r.h)
        if len(a) == 2: a = (a[0][0], a[0][1], a[1][0], a[1][1])
        x, y, w, h = a
        self.x, self.y, self.w, self.h = int(x), int(y), int(w), int(h)
    width = property(lambda s: s.w, lambda s, v: setattr(s, "w", int(v)))
    height = property(lambda s: s.h, lambda s, v: setattr(s, "h", int(v)))
    left = property(lambda s: s.x, lambda s, v: setattr(s, "x", int(v)))
    top = property(lambda s: s.y, lambda s, v: setattr(s, "y", int(v)))
    right = property(lambda s: s.x + s.w, lambda s, v: setattr(s, "x", int(v) - s.w))
    bottom = property(lambda s: s.y + s.h, lambda s, v: setattr(s, "y", int(v) - s.h))
    centerx = property(lambda s: s.x + s.w // 2, lambda s, v: setattr(s, "x", int(v) - s.w // 2))
    centery = property(lambda s: s.y + s.h // 2, lambda s, v: setattr(s, "y", int(v) - s.h // 2))
    size = property(lambda s: (s.w, s.h), lambda s, v: (setattr(s, "w", int(v[0])), setattr(s, "h", int(v[1]))))
    center = property(lambda s: (s.centerx, s.centery), lambda s, v: (setattr(s, "centerx", v[0]), setattr(s, "centery", v[1])))
    topleft = property(lambda s: (s.x, s.y), lambda s, v: (setattr(s, "left", v[0]), setattr(s, "top", v[1])))
    topright = property(lambda s: (s.right, s.y), lambda s, v: (setattr(s, "right", v[0]), setattr(s, "top", v[1])))
    bottomleft = property(lambda s: (s.x, s.bottom), lambda s, v: (setattr(s, "left", v[0]), setattr(s, "bottom", v[1])))
    bottomright = property(lambda s: (s.right, s.bottom), lambda s, v: (setattr(s, "right", v[0]), setattr(s, "bottom", v[1])))
    midtop = property(lambda s: (s.centerx, s.y), lambda s, v: (setattr(s, "centerx", v[0]), setattr(s, "top", v[1])))
    midbottom = property(lambda s: (s.centerx, s.bottom), lambda s, v: (setattr(s, "centerx", v[0]), setattr(s, "bottom", v[1])))
    midleft = property(lambda s: (s.x, s.centery), lambda s, v: (setattr(s, "left", v[0]), setattr(s, "centery", v[1])))
    midright = property(lambda s: (s.right, s.centery), lambda s, v: (setattr(s, "right", v[0]), setattr(s, "centery", v[1])))
    def copy(self): return Rect(self.x, self.y, self.w, self.h)
    def move(self, dx, dy=None):
        if dy is None: dx, dy = dx
        return Rect(self.x + dx, self.y + dy, self.w, self.h)
    def move_ip(self, dx, dy=None):
        if dy is None: dx, dy = dx
        self.x += int(dx); self.y += int(dy)
    def inflate(self, dx, dy=None):
        if dy is None: dx, dy = dx
        return Rect(self.x - dx // 2, self.y - dy // 2, self.w + dx, self.h + dy)
    def inflate_ip(self, dx, dy=None):
        r = self.inflate(dx, dy); self.x, self.y, self.w, self.h = r.x, r.y, r.w, r.h
    def clamp(self, o):
        r = self.copy(); r.clamp_ip(o); return r
    def clamp_ip(self, o):
        o = Rect(o)
        self.x = o.centerx - self.w // 2 if self.w > o.w else max(o.x, min(self.x, o.right - self.w))
        self.y = o.centery - self.h // 2 if self.h > o.h else max(o.y, min(self.y, o.bottom - self.h))
    def colliderect(self, o, *more):
        o = Rect(o) if not more else Rect(o, *more)
        return self.x < o.x + o.w and o.x < self.x + self.w and self.y < o.y + o.h and o.y < self.y + self.h and self.w > 0 and self.h > 0 and o.w > 0 and o.h > 0
    def collidepoint(self, x, y=None):
        if y is None: x, y = x
        return self.x <= x < self.x + self.w and self.y <= y < self.y + self.h
    def collidelist(self, lst):
        for i, r in enumerate(lst):
            if self.colliderect(r): return i
        return -1
    def collidelistall(self, lst): return [i for i, r in enumerate(lst) if self.colliderect(r)]
    def contains(self, o):
        o = Rect(o); return self.x <= o.x and self.y <= o.y and o.right <= self.right and o.bottom <= self.bottom
    def union(self, o):
        o = Rect(o); x, y = min(self.x, o.x), min(self.y, o.y)
        return Rect(x, y, max(self.right, o.right) - x, max(self.bottom, o.bottom) - y)
    def __iter__(self): return iter((self.x, self.y, self.w, self.h))
    def __getitem__(self, i): return (self.x, self.y, self.w, self.h)[i]
    def __len__(self): return 4
    def __eq__(self, o):
        try: return tuple(self) == tuple(Rect(o))
        except Exception: return False
    def __bool__(self): return self.w > 0 and self.h > 0
    def __repr__(self): return "<rect(%d, %d, %d, %d)>" % (self.x, self.y, self.w, self.h)
FRect = Rect

def _r(rect):
    if isinstance(rect, Rect): return rect
    return Rect(rect)

# ---------- Surface ----------
class Surface:
    def __init__(self, size, flags=0, *a, _id=None, _new=True):
        self._w, self._h = int(size[0]), int(size[1])
        if _id is None:
            _sid[0] += 1; _id = _sid[0]
        self._id = _id
        if _new and _id != 0: _ops.append(["S", _id, self._w, self._h])
    def get_width(self): return self._w
    def get_height(self): return self._h
    def get_size(self): return (self._w, self._h)
    def get_rect(self, **kw):
        r = Rect(0, 0, self._w, self._h)
        for k, v in kw.items(): setattr(r, k, v)
        return r
    def fill(self, color, rect=None, special_flags=0):
        if rect is None: _ops.append(["F", self._id, _css(color)]); return self.get_rect()
        r = _r(rect); _ops.append(["R", self._id, _css(color), r.x, r.y, r.w, r.h, 0, 0]); return r
    def blit(self, src, dest=(0, 0), area=None, special_flags=0):
        if isinstance(dest, Rect): x, y = dest.x, dest.y
        else: x, y = dest[0], dest[1]
        if area is not None:
            a = _r(area); _ops.append(["B", self._id, src._id, round(x), round(y), a.x, a.y, a.w, a.h])
        else: _ops.append(["B", self._id, src._id, round(x), round(y)])
        return Rect(x, y, src._w, src._h)
    def blits(self, seq, doreturn=1): return [self.blit(*s) for s in seq]
    def set_alpha(self, a, flags=0): _ops.append(["A", self._id, 255 if a is None else max(0, min(255, int(a)))])
    def set_colorkey(self, *a): pass
    def convert(self, *a): return self
    def convert_alpha(self, *a): return self
    def copy(self):
        s = Surface((self._w, self._h)); s.blit(self, (0, 0)); return s
    def subsurface(self, rect):
        r = _r(rect); s = Surface((r.w, r.h)); s.blit(self, (0, 0), r); return s
    def __del__(self):
        try:
            if self._id: _ops.append(["D", self._id])    # the page lets its canvas go
        except Exception: pass
    def __repr__(self): return "<Surface(%dx%d)>" % (self._w, self._h)

# ---------- pygame.display ----------
class _Mod(_types.ModuleType):
    def __init__(self, name): super().__init__("pygame." + name)

display = _Mod("display")
def _set_mode(size=(640, 480), flags=0, *a, **k):
    w, h = int(size[0]) or 640, int(size[1]) or 480
    w, h = max(16, min(w, 1600)), max(16, min(h, 1200))
    _screen[0] = Surface((w, h), _id=0, _new=False)
    _ops.clear()
    js._gopen(w, h, _state["cap"])
    return _screen[0]
def _flip(*a):
    if _screen[0] is None: raise error("video system not initialized: call pygame.display.set_mode() first")
    js._gframe(json.dumps(_ops, separators=(",", ":")))
    _ops.clear()
    # at most ~60 frames a second even without a Clock, so a loop with no tick() doesn't flood the page
    now = _t.time(); wait = _state["last"] + 1 / 62 - now
    if wait > 0: js._gsleep(wait * 1000)
    _state["last"] = _t.time()
def _set_caption(title, icontitle=None):
    _state["cap"] = str(title)
    js._gcap(_state["cap"])
display.set_mode = _set_mode
display.flip = _flip
display.update = lambda *a: _flip()
display.set_caption = _set_caption
display.get_caption = lambda: (_state["cap"], _state["cap"])
display.get_surface = lambda: _screen[0]
display.init = lambda: None
display.quit = lambda: None
display.get_init = lambda: True
display.set_icon = lambda *a: None
display.Info = lambda: type("VideoInfo", (), {"current_w": 1280, "current_h": 720})()

# ---------- pygame.draw ----------
draw = _Mod("draw")
def _pt(p): return [round(p[0]), round(p[1])]
def _d_rect(s, color, rect, width=0, border_radius=0, *a, **k):
    r = _r(rect); _ops.append(["R", s._id, _css(color), r.x, r.y, r.w, r.h, int(width), int(border_radius)]); return r
def _d_circle(s, color, center, radius, width=0, *a, **k):
    _ops.append(["C", s._id, _css(color), round(center[0]), round(center[1]), radius, int(width)])
    return Rect(center[0] - radius, center[1] - radius, radius * 2, radius * 2)
def _d_ellipse(s, color, rect, width=0):
    r = _r(rect); _ops.append(["E", s._id, _css(color), r.x, r.y, r.w, r.h, int(width)]); return r
def _d_line(s, color, start, end, width=1):
    _ops.append(["L", s._id, _css(color), [_pt(start), _pt(end)], 0, int(width)])
    return Rect(min(start[0], end[0]), min(start[1], end[1]), abs(end[0] - start[0]) + 1, abs(end[1] - start[1]) + 1)
def _d_lines(s, color, closed, points, width=1):
    _ops.append(["L", s._id, _css(color), [_pt(p) for p in points], 1 if closed else 0, int(width)]); return Rect(0, 0, 0, 0)
def _d_polygon(s, color, points, width=0):
    _ops.append(["P", s._id, _css(color), [_pt(p) for p in points], int(width)]); return Rect(0, 0, 0, 0)
def _d_arc(s, color, rect, start, stop, width=1):
    r = _r(rect); _ops.append(["Q", s._id, _css(color), r.x, r.y, r.w, r.h, start, stop, int(width)]); return r
draw.rect, draw.circle, draw.ellipse, draw.line, draw.aaline = _d_rect, _d_circle, _d_ellipse, _d_line, _d_line
draw.lines, draw.aalines, draw.polygon, draw.arc = _d_lines, _d_lines, _d_polygon, _d_arc

# ---------- pygame.font ----------
font = _Mod("font")
class Font:
    def __init__(self, name=None, size=24):
        self._size = max(4, int(size)); self.bold = False; self.italic = False
        n = (name or "").lower() if isinstance(name, str) else ""
        self.family = "monospace" if "mono" in n or "courier" in n or "consol" in n else "serif" if "serif" in n and "sans" not in n or "times" in n else "sans-serif"
        self._px = round(self._size * 0.75)       # pygame's default font is smaller than its size
    def _css(self): return ("italic " if self.italic else "") + ("bold " if self.bold else "") + str(self._px) + "px " + self.family
    def size_of(self, text): return (int(js._gmeasure(str(text), self._css())), self.get_linesize())
    def get_linesize(self): return round(self._px * 1.25)
    def get_height(self): return self.get_linesize()
    def set_bold(self, b): self.bold = bool(b)
    def set_italic(self, b): self.italic = bool(b)
    def render(self, text, antialias=True, color=(0, 0, 0), background=None):
        text = str(text).replace("\\n", " ")
        w, h = self.size_of(text)
        s = Surface((max(1, w), h))
        _ops.append(["T", s._id, text, self._css(), _css(color), _css(background) if background is not None else ""])
        return s
Font.size = lambda self, text: self.size_of(text)
font.Font = Font
font.SysFont = lambda name=None, size=24, bold=False, italic=False: _sysfont(name, size, bold, italic)
def _sysfont(name, size, bold, italic):
    f = Font(name if isinstance(name, str) else None, size); f._px = size; f.bold = bold; f.italic = italic; return f
font.init = lambda: None
font.get_init = lambda: True
font.get_fonts = lambda: ["arial", "couriernew", "timesnewroman"]
font.match_font = lambda *a, **k: None
font.get_default_font = lambda: "freesansbold.ttf"

# ---------- pygame.transform ----------
transform = _Mod("transform")
def _t_new(src, w, h, kind, *args):
    s = Surface((max(1, round(w)), max(1, round(h)))); _ops.append(["X", s._id, src._id, kind] + list(args)); return s
def _t_rotate(src, angle):
    a = math.radians(angle); c, n = abs(math.cos(a)), abs(math.sin(a))
    return _t_new(src, src._w * c + src._h * n, src._w * n + src._h * c, "r", angle)
transform.rotate = _t_rotate
transform.scale = lambda src, size, *a: _t_new(src, size[0], size[1], "s")
transform.smoothscale = transform.scale
transform.scale_by = lambda src, f, *a: _t_new(src, src._w * (f if not isinstance(f, (tuple, list)) else f[0]), src._h * (f if not isinstance(f, (tuple, list)) else f[1]), "s")
transform.flip = lambda src, fx, fy: _t_new(src, src._w, src._h, "f", 1 if fx else 0, 1 if fy else 0)
transform.rotozoom = lambda src, angle, scale: transform.scale_by(_t_rotate(src, angle), scale)

# ---------- events, keys, mouse ----------
QUIT, ACTIVEEVENT, KEYDOWN, KEYUP, MOUSEMOTION, MOUSEBUTTONDOWN, MOUSEBUTTONUP, MOUSEWHEEL, TEXTINPUT, USEREVENT = 256, 32768, 768, 769, 1024, 1025, 1026, 1027, 771, 32866
NOEVENT = 0
_EVN = {256: "Quit", 768: "KeyDown", 769: "KeyUp", 1024: "MouseMotion", 1025: "MouseButtonDown", 1026: "MouseButtonUp", 1027: "MouseWheel"}
class Event:
    def __init__(self, type, d=None, **kw):
        self.type = type; self.__dict__.update(d or {}); self.__dict__.update(kw)
    @property
    def dict(self): return {k: v for k, v in self.__dict__.items() if k != "type"}
    def __repr__(self): return "<Event(%d-%s %s)>" % (self.type, _EVN.get(self.type, "UserEvent"), self.dict)
EventType = Event

def _pump():
    raw = js._gpump()
    if not raw: return
    for t, a, b, c in json.loads(raw):
        if t == KEYDOWN:
            _state["keys"].add(a); _state["mods"] = c
            _state["queue"].append(Event(KEYDOWN, key=a, unicode=chr(b) if b else "", mod=c, scancode=0))
        elif t == KEYUP:
            _state["keys"].discard(a); _state["mods"] = c
            _state["queue"].append(Event(KEYUP, key=a, unicode="", mod=c, scancode=0))
        elif t == MOUSEMOTION:
            _state["queue"].append(Event(MOUSEMOTION, pos=(a, b), rel=(0, 0), buttons=((c & 1) and 1, (c & 4) and 1, (c & 2) and 1)))
        elif t in (MOUSEBUTTONDOWN, MOUSEBUTTONUP):
            _state["queue"].append(Event(t, pos=(a, b), button=c))
        elif t == MOUSEWHEEL:
            _state["queue"].append(Event(MOUSEWHEEL, x=0, y=a, flipped=False))
        elif t == QUIT:
            _state["queue"].append(Event(QUIT))
    if len(_state["queue"]) > 500: del _state["queue"][:-500]

event = _Mod("event")
def _ev_match(e, types):
    if types is None: return True
    if isinstance(types, int): return e.type == types
    return e.type in types
def _ev_get(eventtype=None, pump=True, exclude=None):
    if pump: _pump()
    q = _state["queue"]
    out = [e for e in q if _ev_match(e, eventtype) and not (exclude is not None and _ev_match(e, exclude))]
    _state["queue"] = [e for e in q if e not in out]
    return out
def _ev_poll():
    _pump()
    return _state["queue"].pop(0) if _state["queue"] else Event(NOEVENT)
def _ev_wait(timeout=0):
    end = _t.time() + (timeout / 1000 if timeout else 1e9)
    while True:
        _pump()
        if _state["queue"]: return _state["queue"].pop(0)
        if _t.time() > end: return Event(NOEVENT)
        js._gsleep(15)
event.get, event.poll, event.wait, event.pump = _ev_get, _ev_poll, _ev_wait, _pump
event.peek = lambda eventtype=None, pump=True: (_pump(), any(_ev_match(e, eventtype) for e in _state["queue"]))[1]
event.clear = lambda *a, **k: (_pump(), _state.__setitem__("queue", []))[0]
event.post = lambda e: _state["queue"].append(e) or True
event.Event = Event
event.set_grab = lambda *a: None
event.set_allowed = lambda *a: None
event.set_blocked = lambda *a: None
event.custom_type = lambda: USEREVENT + 1

class _Pressed:
    def __init__(self, keys): self._k = set(keys)
    def __getitem__(self, k): return k in self._k
    def __len__(self): return 512
key = _Mod("key")
key.get_pressed = lambda: (_pump(), _Pressed(_state["keys"]))[1]
key.get_mods = lambda: _state["mods"]
key.set_repeat = lambda *a: None
key.get_focused = lambda: True
def _key_name(k):
    for n, v in _KEYS.items():
        if v == k: return n[2:].lower() if len(n) > 3 else n[2:]
    return ""
key.name = _key_name

mouse = _Mod("mouse")
def _mouse():
    _pump(); return json.loads(js._gmouse())
mouse.get_pos = lambda: tuple(_mouse()[:2])
mouse.get_pressed = lambda num_buttons=3: (lambda b: (bool(b & 1), bool(b & 4), bool(b & 2)) + ((False, False) if num_buttons == 5 else ()))(_mouse()[2])
mouse.set_visible = lambda v: js._gcursor(bool(v))
mouse.get_visible = lambda: True
mouse.get_rel = lambda: (0, 0)
mouse.set_pos = lambda *a: None

# ---------- time ----------
time = _Mod("time")
class Clock:
    def __init__(self): self._last = _t.time(); self._fps = 0.0; self._dt = 0
    def tick(self, framerate=0):
        if framerate:
            wait = self._last + 1 / framerate - _t.time()
            if wait > 0: js._gsleep(wait * 1000)
        now = _t.time(); self._dt = int((now - self._last) * 1000); self._last = now
        if self._dt: self._fps = 0.9 * self._fps + 0.1 * (1000 / self._dt) if self._fps else 1000 / self._dt
        return self._dt
    tick_busy_loop = tick
    def get_time(self): return self._dt
    def get_rawtime(self): return self._dt
    def get_fps(self): return self._fps
time.Clock = Clock
time.get_ticks = lambda: int((_t.time() - _state["t0"]) * 1000)
time.delay = time.wait = lambda ms: (js._gsleep(int(ms)), int(ms))[1]
time.set_timer = lambda *a, **k: None

# ---------- sound and pictures: the project's own files («🖼 صور وأصوات» on the page) and a few built-in sounds ----------
_BUILTIN = {"coin": 0.35, "jump": 0.3, "hit": 0.2, "laser": 0.25, "explosion": 0.8, "powerup": 0.6, "click": 0.05, "lose": 0.9}
def _asset(path):
    """the project's file with this name (folders in the path don't matter: "images/ship.png" finds ship.png)"""
    name = str(path).replace("\\\\", "/").split("/")[-1].strip()
    raw = js._gasset(name)
    return (name, json.loads(raw)) if raw else (name, None)
def _missing(name, what):
    return FileNotFoundError("No file '%s' in this project: add it from «🖼 صور وأصوات» (%s)" % (name, what))

image = _Mod("image")
def _img_load(file, namehint=""):
    name, a = _asset(file)
    if not a or a.get("k") != "img": raise _missing(name, "image")
    s = Surface((a["w"], a["h"])); _ops.append(["I", s._id, a["n"]]); return s
image.load = _img_load
image.load_basic = image.load_extended = _img_load
image.save = lambda *a, **k: None
image.get_extended = lambda: True

_play = [0]
def _snd(cmd, **kw): js._gsound(cmd, json.dumps(kw))
class Channel:
    def __init__(self, sound): self._s = sound
    def stop(self): self._s.stop()
    def get_busy(self): return _t.time() < self._s._until
    def set_volume(self, v, *a): self._s.set_volume(v)
    def fadeout(self, ms): self._s.stop()
class _Sound:
    _n = [0]
    def __init__(self, file=None, buffer=None, **k):
        if file is None: file = k.get("file", "")
        name, a = _asset(file)
        key = name.lower().rsplit(".", 1)[0] if name.lower().endswith((".wav", ".mp3", ".ogg", ".m4a")) else name.lower()
        if a and a.get("k") == "snd": self._name, self._len = a["n"], float(a.get("s") or 0)
        elif key in _BUILTIN: self._name, self._len = key, _BUILTIN[key]
        else: raise _missing(name, "sound — or a built-in one: " + ", ".join(_BUILTIN))
        _Sound._n[0] += 1; self._sid = _Sound._n[0]; self._vol = 1.0; self._until = 0.0
    def play(self, loops=0, maxtime=0, fade_ms=0):
        _play[0] += 1; _snd("play", pid=_play[0], name=self._name, vol=self._vol, loops=int(loops), sid=self._sid)
        self._until = _t.time() + (1e9 if loops < 0 else self._len * (int(loops) + 1))
        return Channel(self)
    def stop(self): _snd("stop", sid=self._sid); self._until = 0.0
    def fadeout(self, ms): self.stop()
    def set_volume(self, v): self._vol = max(0.0, min(1.0, float(v))); _snd("vol", sid=self._sid, vol=self._vol)
    def get_volume(self): return self._vol
    def get_length(self): return self._len
    def get_num_channels(self): return 1 if _t.time() < self._until else 0
mixer = _Mod("mixer")
mixer.Sound = _Sound
mixer.Channel = lambda i=0: None
mixer.init = mixer.quit = mixer.pre_init = lambda *a, **k: None
mixer.get_init = lambda: (44100, -16, 2)
mixer.stop = lambda: _snd("stopall")
mixer.pause = lambda: _snd("mpause")
mixer.unpause = lambda: _snd("mresume")
mixer.set_num_channels = lambda n: None
mixer.get_num_channels = lambda: 8
mixer.get_busy = lambda: False
music = _Mod("mixer.music")
_mus = {"name": None, "until": 0.0, "len": 0.0, "vol": 1.0}
def _m_load(file, *a):
    name, a2 = _asset(file)
    key = name.lower().rsplit(".", 1)[0]
    if a2 and a2.get("k") == "snd": _mus["name"], _mus["len"] = a2["n"], float(a2.get("s") or 0)
    elif key in _BUILTIN: _mus["name"], _mus["len"] = key, _BUILTIN[key]
    else: raise _missing(name, "music")
def _m_play(loops=0, start=0.0, fade_ms=0):
    if not _mus["name"]: raise error("music not loaded")
    _play[0] += 1; _snd("mplay", pid=_play[0], name=_mus["name"], loops=int(loops))
    _mus["until"] = _t.time() + (1e9 if loops < 0 else _mus["len"] * (int(loops) + 1))
def _m_stop(): _snd("mstop"); _mus["until"] = 0.0
def _m_vol(v): _mus["vol"] = max(0.0, min(1.0, float(v))); _snd("mvol", vol=_mus["vol"])
music.load, music.play, music.stop, music.set_volume = _m_load, _m_play, _m_stop, _m_vol
music.get_volume = lambda: _mus["vol"]
music.get_busy = lambda: _t.time() < _mus["until"]
music.fadeout = lambda ms: _m_stop()
music.unload = lambda: _mus.update(name=None)
music.pause = lambda: _snd("mpause")
music.unpause = lambda: _snd("mresume")
music.rewind = lambda: None
music.queue = lambda *a, **k: None
mixer.music = music

# ---------- pygame itself ----------
class error(RuntimeError): pass
def init():
    _state["init"] = True; _state["t0"] = _state["t0"] or _t.time(); return (6, 0)
def quit():
    _state["init"] = False
    if _screen[0] is not None and _ops:
        try: _flip()
        except Exception: pass
def get_init(): return _state["init"]
version = _Mod("version"); version.ver = "2.5.0 (Robo)"; version.vernum = (2, 5, 0)
ver = version.ver

_KEYS = {"K_BACKSPACE": 8, "K_TAB": 9, "K_RETURN": 13, "K_ESCAPE": 27, "K_SPACE": 32, "K_DELETE": 127,
         "K_UP": 1073741906, "K_DOWN": 1073741905, "K_LEFT": 1073741904, "K_RIGHT": 1073741903,
         "K_LSHIFT": 1073742049, "K_RSHIFT": 1073742053, "K_LCTRL": 1073742048, "K_RCTRL": 1073742052, "K_LALT": 1073742050, "K_RALT": 1073742054,
         "K_HOME": 1073741898, "K_END": 1073741901, "K_PAGEUP": 1073741899, "K_PAGEDOWN": 1073741902,
         "K_PLUS": 43, "K_MINUS": 45, "K_EQUALS": 61, "K_PERIOD": 46, "K_COMMA": 44, "K_SLASH": 47}
for _i in range(10): _KEYS["K_%d" % _i] = 48 + _i
for _c in "abcdefghijklmnopqrstuvwxyz": _KEYS["K_" + _c] = ord(_c)
for _i in range(1, 13): _KEYS["K_F%d" % _i] = 1073741881 + _i
KMOD_NONE, KMOD_SHIFT, KMOD_CTRL, KMOD_ALT = 0, 3, 192, 768
BUTTON_LEFT, BUTTON_MIDDLE, BUTTON_RIGHT = 1, 2, 3
SRCALPHA, RESIZABLE, FULLSCREEN, NOFRAME, SCALED, DOUBLEBUF, HWSURFACE = 65536, 16, 1, 32, 512, 1073741824, 1
globals().update(_KEYS)

locals_ = _Mod("locals")
for _n, _v in list(globals().items()):
    if _n.isupper() and isinstance(_v, int): setattr(locals_, _n, _v)
locals_.Rect, locals_.Color = Rect, Color
`;let a=null,i=null,T=null,h=null,g=null,_=null;const o=(s,e={})=>self.postMessage({type:s,...e});let d=[];const y=()=>{d.length&&(o("turtle",{steps:d}),d=[])};self._tstep=(s,e,n,t,l,c,r,p)=>{d.push([s,e,n,t,l,c,r,p]),d.length>=100&&y()},self._tcmd=(s,e,n)=>{d.push({cmd:s,a:e,b:n})};const w=new TextDecoder;self._rimg=s=>o("img",{png:s});let u=null;self._simframe=s=>o("simframe",{s}),self._simterm=s=>o("simterm",{s}),self._simwait=s=>{u&&Atomics.wait(new Int32Array(u,0,1),0,0,s)},self._simpoll=()=>{if(!u)return null;const s=new Int32Array(u,0,2);if(Atomics.load(s,0)!==1)return null;const e=w.decode(new Uint8Array(u,8,Atomics.load(s,1)).slice());return Atomics.store(s,0,0),e};const L=/^[ \t]*(?:import|from)[ \t]+pygame\b/m;let m=0,x=null;self._gopen=(s,e,n)=>{y(),o("gopen",{w:s,h:e,cap:n})},self._gcap=s=>o("gcap",{cap:s}),self._gcursor=s=>o("gcursor",{v:s}),self._gframe=s=>o("gframe",{ops:s}),self._gsleep=s=>{s=Math.max(0,Math.min(1e4,+s||0)),_&&Atomics.wait(new Int32Array(_,16,1),0,0,s)},self._gpump=()=>{if(!_)return"";const s=new Int32Array(_),e=Atomics.load(s,0);if(e===m)return"";e-m>256&&(m=e-256);const n=[];for(;m<e;m++){const t=16+m%256*4;n.push([s[t],s[t+1],s[t+2],s[t+3]])}return JSON.stringify(n)};let v={};self._gasset=s=>{const e=t=>String(t).toLowerCase().replace(/\s+/g,"_"),n=Object.prototype.hasOwnProperty.call(v,s)?s:Object.keys(v).find(t=>e(t)===e(s));return n?JSON.stringify(Object.assign({n},v[n])):""},self._gsound=(s,e)=>{let n={};try{n=JSON.parse(e)}catch{}o("gsound",{cmd:s,a:n})},self._gmouse=()=>{if(!_)return"[0,0,0]";const s=new Int32Array(_);return"["+s[1]+","+s[2]+","+s[3]+"]"},self._gmeasure=(s,e)=>{try{return x||(x=new OffscreenCanvas(4,4).getContext("2d")),x.font=e,Math.ceil(x.measureText(s).width)}catch{return s.length*10}};const R=/^[ \t]*(?:import|from)[ \t]+(?:robo_sim|rclpy|tf2_ros|tf2_geometry_msgs|rosbag2_py|robo_ros|turtlesim|std_msgs|geometry_msgs|sensor_msgs|example_interfaces|std_srvs|builtin_interfaces)\b/m,N="scipy-1.12.0-cp312-cp312-pyodide_2024_0_wasm32.whl",S=["/vendor/pyodide/","https://fastly.jsdelivr.net/pyodide/v0.26.4/full/"];let E="",k=null;const b={messageCallback:()=>{},errorCallback:()=>{}};async function z(s){if(!(!/^[ \t]*(?:import|from)[ \t]+(?:scipy|sklearn)\b/m.test(s)||a.loadedPackages.scipy)){if(k===null)try{const e=await fetch(E+N,{method:"HEAD"});k=e.ok&&!/html/i.test(e.headers.get("content-type")||"")}catch{k=!1}if(!k){o("out",{s:`⏳ بنحمّل مكتبة scipy أول مرة (حوالي 47 ميجا)…
`,sys:1}),await a.loadPackage(["numpy","openblas"],b);for(const e of S){try{await a.loadPackage(e+N,b)}catch{}if(a.loadedPackages.scipy)return}}}}function I(s){const e=Math.random().toString(36).slice(2)+Date.now().toString(36);for(o("input",{prompt:s,id:e});;){const n=new XMLHttpRequest;try{n.open("GET","/__robo_input__?id="+e,!1),n.send(null)}catch{throw new Error("NO_INPUT")}if(n.status!==200)throw new Error("NO_INPUT");if(n.responseText!=="\0AGAIN")return n.responseText==="\0STOP"?null:n.responseText}}self._rinput=s=>{if(y(),!i)return I(String(s));const e=new Int32Array(i,4,1),n=new Int32Array(i,8,1);if(Atomics.store(e,0,0),o("input",{prompt:String(s)}),Atomics.wait(e,0,0),Atomics.load(e,0)===2)return Atomics.store(e,0,0),null;const t=w.decode(new Uint8Array(T,0,Atomics.load(n,0)).slice());return Atomics.store(e,0,0),t};let f=null,K=new Set;const O=s=>{g&&Atomics.wait(new Int32Array(g,4,1),0,0,s)};self._rwant=s=>f==="step"||f==="slow"||f==="bp"&&K.has(s),self._rpause=(s,e)=>{y();const n=f!=="slow"&&!!g;if(o("pause",{line:s,vars:e,wait:n}),!n){O(f==="slow"?380:0);return}const t=new Int32Array(g,0,1);for(Atomics.store(t,0,0);;){Atomics.wait(t,0,0,250);const l=Atomics.load(t,0);if(l===1){f="step";break}if(l===2){f="bp";break}if(l===3||i&&new Uint8Array(i,0,1)[0])break}o("resume",{})};const C=String.raw`
import sys, math, types, builtins, js, os
os.environ["MPLBACKEND"] = "AGG"       # draw into memory; _robo_show() sends the pictures to the page
def _robo_show(*a, **k):
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is None:
        return
    import io
    from pyodide.ffi import to_js
    for n in plt.get_fignums():
        b = io.BytesIO()
        plt.figure(n).savefig(b, format="png", dpi=100, bbox_inches="tight")
        js._rimg(to_js(b.getvalue()))
    plt.close("all")
class _Stopped(BaseException): pass
def _input(prompt=""):
    try:
        r = js._rinput(str(prompt))
    except Exception as e:
        if "NO_INPUT" in str(e):
            raise RuntimeError("NO_INPUT") from None
        raise
    if r is None:
        raise KeyboardInterrupt()
    print(str(prompt) + r)
    return r
builtins.input = _input

class Turtle:
    def __init__(self):
        self._x = 0.0; self._y = 0.0; self._h = 0.0; self._down = True; self._c = "black"; self._fc = "black"; self._w = 1.0; self._v = True; self._fill = False
        self._send()
    def _send(self): js._tstep(self._x, self._y, self._h, self._down, self._c, self._w, self._v, self._fc if self._fill else "")
    def forward(self, d):
        d = float(d); a = math.radians(self._h)
        self._x += d * math.cos(a); self._y += d * math.sin(a); self._send()
    fd = forward
    def backward(self, d): self.forward(-float(d))
    bk = backward; back = backward
    def left(self, a): self._h = (self._h + float(a)) % 360; self._send()
    lt = left
    def right(self, a): self.left(-float(a))
    rt = right
    def setheading(self, a): self._h = float(a) % 360; self._send()
    seth = setheading
    def penup(self): self._down = False
    pu = penup; up = penup
    def pendown(self): self._down = True
    pd = pendown; down = pendown
    def isdown(self): return self._down
    def color(self, *c):
        if len(c) == 1: self._c = self._fc = str(c[0])
        elif len(c) >= 2: self._c = str(c[0]); self._fc = str(c[1])
        return self._c
    def pencolor(self, *c):
        if c: self._c = str(c[0])
        return self._c
    def fillcolor(self, *c):
        if c: self._fc = str(c[0])
        return self._fc
    def begin_fill(self): self._fill = True; js._tcmd("bfill", self._fc, 0); self._send()
    def end_fill(self): self._fill = False; js._tcmd("efill", self._fc, 0)
    def pensize(self, w=None):
        if w is not None: self._w = float(w)
        return self._w
    width = pensize
    def goto(self, x, y=None):
        if y is None: x, y = x
        self._x = float(x); self._y = float(y); self._send()
    setpos = goto; setposition = goto
    def setx(self, x): self.goto(x, self._y)
    def sety(self, y): self.goto(self._x, y)
    def home(self): self.goto(0, 0); self.setheading(0)
    def circle(self, r, extent=360, steps=None):
        r = float(r); extent = float(extent); n = int(steps or max(12, min(72, abs(extent) / 6)))
        step = 2 * abs(r) * math.sin(math.radians(abs(extent) / n / 2)); turn = extent / n * (1 if r >= 0 else -1)
        self.left(turn / 2)
        for _ in range(n):
            self.forward(step); self.left(turn)
        self.left(-turn / 2)
    def dot(self, size=None, *c): js._tcmd("dot", float(size or max(self._w + 4, self._w * 2)), str(c[0]) if c else self._c)
    def stamp(self): pass
    def speed(self, *a): js._tcmd("speed", float(a[0]) if a and isinstance(a[0], (int, float)) else 6, 0)
    def shape(self, *a): pass
    def hideturtle(self): self._v = False; self._send()
    ht = hideturtle
    def showturtle(self): self._v = True; self._send()
    st = showturtle
    def write(self, txt, *a, **k): js._tcmd("write", str(txt), self._c)
    def xcor(self): return round(self._x, 2)
    def ycor(self): return round(self._y, 2)
    def heading(self): return self._h
    def position(self): return (round(self._x, 2), round(self._y, 2))
    pos = position
    def distance(self, x, y=None):
        if y is None: x, y = x
        return math.hypot(self._x - float(x), self._y - float(y))
    def clear(self): js._tcmd("clear", 0, 0)
    def reset(self): js._tcmd("clear", 0, 0); self.__init__()
class _Screen:
    def bgcolor(self, *a):
        if a: js._tcmd("bg", str(a[0]), 0)
    def title(self, *a): pass
    def setup(self, *a, **k): pass
    def exitonclick(self): pass
    def mainloop(self): pass
    def tracer(self, *a): pass
    def update(self): pass
    def colormode(self, *a): pass
_tm = types.ModuleType("turtle")
_tm.Turtle = Turtle; _tm.Pen = Turtle; _tm.Screen = lambda: _Screen()
_tm.done = lambda: None; _tm.mainloop = lambda: None; _tm.exitonclick = lambda: None
_tm.bgcolor = lambda *a: _Screen().bgcolor(*a)
_default = []
def _dt():
    if not _default: _default.append(Turtle())
    return _default[0]
for _n in ["forward","fd","backward","bk","back","left","lt","right","rt","setheading","seth","penup","pu","up","pendown","pd","down","isdown","color","pencolor","fillcolor","begin_fill","end_fill","pensize","width","goto","setpos","setposition","setx","sety","home","circle","dot","speed","shape","hideturtle","ht","showturtle","st","write","xcor","ycor","heading","position","pos","distance","clear","reset"]:
    setattr(_tm, _n, (lambda n: lambda *a, **k: getattr(_dt(), n)(*a, **k))(_n))
sys.modules["turtle"] = _tm

def _robo_vars(frame):
    import json
    out, seen = [], set()
    def add(d, scope):
        for k, v in list(d.items()):
            if k.startswith("_") or k in seen or isinstance(v, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type)):
                continue
            seen.add(k)
            try:
                r = repr(v)
            except Exception:
                r = "?"
            if len(r) > 90:
                r = r[:87] + "..."
            out.append([k, type(v).__name__, r, scope])
            if len(out) >= 40:
                return
    if frame.f_code.co_name != "<module>":
        add(frame.f_locals, frame.f_code.co_name)
    add(frame.f_globals, "")
    return json.dumps(out)
def _robo_trace(frame, event, arg):
    if frame.f_code.co_filename != "<exec>":
        return None
    if event == "line" and js._rwant(frame.f_lineno):
        js._rpause(frame.f_lineno, _robo_vars(frame))
    return _robo_trace
`;self.onmessage=async s=>{const e=s.data;if(e.type==="init"){try{i=e.ctl||null,T=e.inp||null,u=e.sim||null,g=e.dbg||null,_=e.gam||null;const n=self.location.origin+"/vendor/pyodide/",l=[e.url&&e.url.startsWith(self.location.origin)?e.url:"",n,e.url,...S].filter((r,p,F)=>r&&F.indexOf(r)===p);let c=null;for(const r of l)try{const{loadPyodide:p}=await import(r+"pyodide.mjs");a=await p({indexURL:r}),E=r;break}catch(p){c=p,a=null}if(!a)throw c||new Error("pyodide");i&&a.setInterruptBuffer(new Uint8Array(i,0,1)),a.setStdout({write:r=>(o("out",{s:w.decode(r)}),r.length)}),a.setStderr({write:r=>(o("out",{s:w.decode(r),err:1}),r.length)}),a.runPython(C),o("ready",{sab:!!i})}catch(n){o("fail",{msg:String(n&&n.message||n)})}return}if(e.type==="run"){i&&(new Uint8Array(i,0,1)[0]=0),d=[],h=a.globals.get("dict")(),h.set("__name__","__main__");let n=null;try{try{await z(e.code)}catch{}const t=L.test(e.code);let l=t?e.code.replace(/^[ \t]*(?:import|from)[ \t]+pygame\b.*$/gm,""):e.code;R.test(l)&&(l=l.replace(/^[ \t]*(?:import|from)[ \t]+(?:robo_sim|rclpy|tf2_ros|tf2_geometry_msgs|rosbag2_py|robo_ros|turtlesim|std_msgs|geometry_msgs|sensor_msgs|example_interfaces|std_srvs|builtin_interfaces)\b.*$/gm,""));try{await a.loadPackagesFromImports(l,b)}catch{}if(t&&(a.globals.set("_ROBO_PYGAME_SRC",A),a.runPython(`import sys, types
_m = types.ModuleType('pygame'); sys.modules['pygame'] = _m
exec(compile(_ROBO_PYGAME_SRC, 'pygame.py', 'exec'), _m.__dict__)
for _n in ('display','draw','event','key','mouse','time','font','transform','mixer','image','version'): sys.modules['pygame.' + _n] = getattr(_m, _n)
sys.modules['pygame.locals'] = _m.locals_; _m.locals = _m.locals_; sys.modules['pygame.mixer.music'] = _m.mixer.music
del _m`),m=_?Atomics.load(new Int32Array(_),0):0,v=e.assets||{}),R.test(e.code)&&/plot_turtles/.test(e.code))try{await a.loadPackage(["matplotlib"],b)}catch{}if(a.loadedPackages.matplotlib&&!self._mplReady)try{a.runPython(`import matplotlib.pyplot as _p
_p.show = _robo_show`),self._mplReady=!0}catch{}const c=R.test(e.code);if(c&&(self._rosReady||(a.runPython(q,{filename:"robo_ros.py"}),self._rosReady=!0),a.runPython("_robo_ros_begin()"),/^[ \t]*(?:import|from)[ \t]+robo_sim\b/m.test(e.code))){if(!a.loadedPackages.numpy)try{await a.loadPackage(["numpy"],b)}catch{}a.globals.set("_ROBO_SIM_SRC",P),a.runPython(`import sys, types
_m = types.ModuleType('robo_sim'); sys.modules['robo_sim'] = _m
exec(compile(_ROBO_SIM_SRC, 'robo_sim.py', 'exec'), _m.__dict__)`)}f=e.dbg&&e.dbg.mode||null,K=new Set(e.dbg&&e.dbg.bps||[]),f&&a.runPython(`import sys
sys.settrace(_robo_trace)`);try{a.runPython(e.code,{globals:h,filename:"<exec>"})}finally{if(f){try{a.runPython(`import sys
sys.settrace(None)`)}catch{}f=null}if(c)try{a.runPython("_robo_ros_end()")}catch{}}}catch(t){n={msg:String(t&&t.message||t),type:t&&t.type||""}}try{self._mplReady&&a.runPython("_robo_show()")}catch{}try{h.destroy()}catch{}y(),o("done",{error:n})}}})();
