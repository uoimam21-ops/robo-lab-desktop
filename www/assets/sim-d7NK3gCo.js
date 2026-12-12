import"./modulepreload-polyfill-B5Qt9EMX.js";/* empty css            */import"./labui-U_yh5XTp.js";import{W as bs,G as ws,af as xs,H as vs,z as ks,ab as Ts,ac as Ss,b as W,P as ts,ar as K,ae as Ns,B as Me,C as ze,M as Ps,S as Rs,ah as Os,as as Ls,a as Es,at as As,F as Ms}from"./OrbitControls-BJhtX41p.js";import{m as zs}from"./py-editor-Dn3_COww.js";import{z as qs}from"./apk-make-Dx8IJ4Hy.js";import{a as as}from"./ask-box-BuLgZdWh.js";import"./index-CKqX49xf.js";import"./index-BLSzdm_9.js";import"./cm-debug-Dn0BTBCF.js";import"./cm-complete-IysfAfti.js";import"./i18n-JTer1C2S.js";const _={avoid:{name:"تجنّب العوائق (LaserScan)",world:"warehouse",files:{"avoider.py":`import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist


class Avoider(Node):
    """امشي لقدام، ولو فيه حاجة قريبة قدامك لف."""
    def __init__(self):
        super().__init__('avoider')
        self.declare_parameter('safe_distance', 0.45)
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        # الـ LiDAR بيبعت BEST_EFFORT: لازم نسمع بنفس الـ QoS (الجزء 10، الفصل 2)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)

    def on_scan(self, scan):
        n = len(scan.ranges)
        front = [r for i, r in enumerate(scan.ranges) if (i < n // 12 or i > n - n // 12) and scan.range_min < r < scan.range_max]
        d = min(front, default=scan.range_max)
        cmd = Twist()
        if d < self.get_parameter('safe_distance').value:
            cmd.angular.z = 1.2
        else:
            cmd.linear.x = 0.2
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Avoider())
`}},wall:{name:"تتبّع الحيطة (P controller)",world:"corridor",files:{"wall_follower.py":`import math
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist


class WallFollower(Node):
    """امشي والحيطة على يمينك على بعد ثابت.
    شعاعين ليزر (يمين عند -90° وقدّام يمين عند -60°) بيدّوا المسافة للحيطة وزاويتها،
    والـ controller بيصلّح الاتنين: kp للمسافة و ka للزاوية. جرّب ka = 0 وشوف الروبوت بيتمايل إزاي."""
    def __init__(self):
        super().__init__('wall_follower')
        self.declare_parameter('distance', 0.4)
        self.declare_parameter('kp', 2.0)
        self.declare_parameter('ka', 1.5)
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)

    def beam(self, scan, deg):
        i = int(round(math.radians(deg % 360) / scan.angle_increment)) % len(scan.ranges)
        r = scan.ranges[i]
        return r if scan.range_min < r < scan.range_max else scan.range_max

    def on_scan(self, scan):
        a, b = self.beam(scan, -90), self.beam(scan, -60)
        front = min(self.beam(scan, d) for d in (-20, -10, 0, 10, 20))
        alpha = math.atan2(a - b * math.cos(math.radians(30)), b * math.sin(math.radians(30)))   # زاوية الحيطة بالنسبة لي
        dist = a * math.cos(alpha)
        p = self.get_parameter
        cmd = Twist()
        if front < 0.45:
            cmd.angular.z = 1.2                                # حيطة قدامي: لف شمال في مكانك
        elif a > 1.2 and b > 1.4:
            cmd.linear.x, cmd.angular.z = 0.12, -0.6           # مفيش حيطة يمين: لف يمين لحد ما تلاقيها
        else:
            cmd.linear.x = 0.18
            cmd.angular.z = max(-1.5, min(1.5, p('kp').value * (p('distance').value - dist) + p('ka').value * alpha))
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(WallFollower())
`}},goal:{name:"روح للهدف بالـ odometry",world:"empty",files:{"go_to_goal.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist


class GoToGoal(Node):
    """روح لنقطة (x, y) بالنظر لـ /odom. افتح RViz: الـ odometry فاكرة إنها وصلت، والحقيقة؟"""
    def __init__(self):
        super().__init__('go_to_goal')
        self.goals = [(4.5, 1.0), (4.5, 4.5), (1.0, 4.5), (1.0, 1.0)]
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)

    def on_odom(self, m):
        if not self.goals:
            self.pub.publish(Twist()); return
        p, q = m.pose.pose.position, m.pose.pose.orientation
        th = 2 * math.atan2(q.z, q.w)
        gx, gy = self.goals[0]
        d = math.hypot(gx - p.x, gy - p.y)
        if d < 0.05:
            self.get_logger().info(f'reached ({gx}, {gy})'); self.goals.pop(0); return
        e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
        cmd = Twist()
        cmd.linear.x = min(0.22, 0.8 * d) if abs(e) < 0.3 else 0.0
        cmd.angular.z = max(-2.0, min(2.0, 3.0 * e))
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(GoToGoal())
`}},line:{name:"متتبّع الخط",world:"line",files:{"line_follower.py":`import rclpy
from rclpy.node import Node
from std_msgs.msg import UInt8MultiArray
from geometry_msgs.msg import Twist


class LineFollower(Node):
    """3 حساسات تحت الروبوت: [شمال، نص، يمين]، 1 = شايف الخط الأسود."""
    def __init__(self):
        super().__init__('line_follower')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(UInt8MultiArray, '/line_sensors', self.on_line, 10)
        self.last = 0.0

    def on_line(self, m):
        left, mid, right = m.data
        cmd = Twist()
        cmd.linear.x = 0.12
        if left and not right: self.last = 1.6
        elif right and not left: self.last = -1.6
        elif mid: self.last = 0.0
        cmd.angular.z = self.last                      # لو ضاع الخط: افتكر آخر اتجاه
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(LineFollower())
`}},team:{name:"أكتر من node: مسار و Marker و TF",world:"warehouse",files:{"avoider.py":null,"path_and_markers.py":`import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from nav_msgs.msg import Odometry, Path
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import PoseStamped, Point
from visualization_msgs.msg import Marker


class Mapper(Node):
    """بيرسم في RViz: المسار اللي الـ odometry فاكراه، ونقط الليزر الأقرب من 0.5 م كـ Marker أحمر."""
    def __init__(self):
        super().__init__('path_and_markers')
        self.path = Path(); self.path.header.frame_id = 'odom'
        self.p_path = self.create_publisher(Path, '/odom_path', 10)
        self.p_mark = self.create_publisher(Marker, '/near_obstacles', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.pose = None

    def on_odom(self, m):
        self.pose = m.pose.pose
        ps = PoseStamped(); ps.header = m.header; ps.pose = m.pose.pose
        self.path.poses.append(ps); self.p_path.publish(self.path)

    def on_scan(self, s):
        import math
        if self.pose is None: return
        q = self.pose.orientation; th = 2 * math.atan2(q.z, q.w)
        mk = Marker(); mk.header.frame_id = 'odom'; mk.ns = 'near'; mk.id = 0; mk.type = Marker.POINTS
        mk.scale.x = mk.scale.y = 0.05; mk.color.r = 1.0; mk.color.a = 1.0
        for i, r in enumerate(s.ranges):
            if s.range_min < r < 0.5:
                a = th + s.angle_min + i * s.angle_increment
                mk.points.append(Point(x=self.pose.position.x + r * math.cos(a), y=self.pose.position.y + r * math.sin(a)))
        self.p_mark.publish(mk)


rclpy.init()
rclpy.spin(Mapper())
`}},teleop:{name:"سوق بنفسك (teleop) واتعلم ros2",world:"maze",files:{"monitor.py":`import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import Range
from std_msgs.msg import Bool


class Monitor(Node):
    """سوق بالأسهم أو W A S D. الـ node دي بتحذّرك لو قرّبت من حيطة أو خبطت."""
    def __init__(self):
        super().__init__('monitor')
        self.create_subscription(Range, '/range', self.on_range, qos_profile_sensor_data)
        self.create_subscription(Bool, '/bumper', self.on_bump, 10)
        self.warned = 0.0

    def on_range(self, m):
        now = self.get_clock().now().nanoseconds / 1e9
        if m.range < 0.25 and now - self.warned > 2:
            self.warned = now; self.get_logger().warn(f'حيطة قدامك على بعد {m.range:.2f} م')

    def on_bump(self, m):
        if m.data: self.get_logger().error('خبطت!')


rclpy.init()
rclpy.spin(Monitor())
`}}};_.team.files["avoider.py"]=_.avoid.files["avoider.py"];_.pid={name:"PID: اقف على بعد 50 سم من الحيطة",world:"empty",plots:["/distance_error.data","/cmd_vel.linear.x"],files:{"pid_stop.py":`import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist
from std_msgs.msg import Float64


class PidStop(Node):
    """امشي لقدام واقف على بعد 50 سم بالظبط من الحيطة اللي قدامك.
    افتح rqt_plot وشوف /distance_error بينزل لصفر.
    جرّب في التيرمنال:  ros2 param set /pid_stop kd 0.0   (من غير D: الروبوت بيتأرجح)
                        ros2 param set /pid_stop ki 0.0   (من غير I: بيقف قبل الهدف بشوية)"""
    def __init__(self):
        super().__init__('pid_stop')
        for name, value in (('target', 0.5), ('kp', 1.2), ('ki', 0.3), ('kd', 0.4)):
            self.declare_parameter(name, value)
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.err_pub = self.create_publisher(Float64, '/distance_error', 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.integral, self.last_err, self.last_t = 0.0, None, None

    def on_scan(self, scan):
        n = len(scan.ranges)
        front = [r for i, r in enumerate(scan.ranges) if (i < 6 or i > n - 6) and scan.range_min < r < scan.range_max]
        t = self.get_clock().now().nanoseconds / 1e9
        err = min(front, default=scan.range_max) - self.get_parameter('target').value   # موجب = لسه بعيد
        dt = 0.2 if self.last_t is None else max(1e-3, t - self.last_t)
        self.integral = max(-0.5, min(0.5, self.integral + err * dt))   # anti-windup: الـ I ليه حد
        deriv = 0.0 if self.last_err is None else (err - self.last_err) / dt
        p = self.get_parameter
        v = p('kp').value * err + p('ki').value * self.integral + p('kd').value * deriv
        cmd = Twist(); cmd.linear.x = max(-0.15, min(0.22, v))          # حدود سرعة الروبوت
        self.pub.publish(cmd)
        self.err_pub.publish(Float64(data=err))
        self.last_err, self.last_t = err, t


rclpy.init()
rclpy.spin(PidStop())
`}};_.safety={name:"فرامل طوارئ: node أمان بين السواق والعجل",world:"warehouse",files:{"reckless_driver.py":`import random
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Twist


class RecklessDriver(Node):
    """سوّاق متهوّر: بيمشي بسرعة ويلف عشوائي، ومش بيبص قدامه خالص.
    لاحظ إنه بينشر على /cmd_vel_raw مش /cmd_vel: الأوامر بتعدّي على node الأمان الأول."""
    def __init__(self):
        super().__init__('reckless_driver')
        self.pub = self.create_publisher(Twist, '/cmd_vel_raw', 10)
        self.rng = random.Random(7)
        self.turn = 0.0
        self.create_timer(0.1, self.tick)
        self.create_timer(2.0, self.new_turn)

    def new_turn(self):
        self.turn = self.rng.choice([0.0, 0.0, 0.8, -0.8])

    def tick(self):
        cmd = Twist(); cmd.linear.x = 0.22; cmd.angular.z = self.turn
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(RecklessDriver())
`,"safety_brake.py":`import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist


class SafetyBrake(Node):
    """بتاخد أوامر السوّاق من /cmd_vel_raw، وبتبعتها للعجل على /cmd_vel بعد ما تتأكد إنها آمنة:
    - حاجة أقرب من 'stop' قدامك: السرعة لقدام = صفر (واللف مسموح عشان تخرج)
    - أقرب من 'slow': السرعة بتقل بالتدريج
    - السوّاق سكت أكتر من نص ثانية: وقّف (watchdog، الجزء 10 الفصل 8)
    جرّب: ros2 param set /safety_brake stop 0.0  وشوف الروبوت بيخبط."""
    def __init__(self):
        super().__init__('safety_brake')
        self.declare_parameter('stop', 0.30)
        self.declare_parameter('slow', 0.80)
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Twist, '/cmd_vel_raw', self.on_cmd, 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.front, self.last_cmd_t, self.braking = 9.9, None, False
        self.create_timer(0.1, self.watchdog)

    def on_scan(self, scan):
        n = len(scan.ranges)
        near = [r for i, r in enumerate(scan.ranges) if (i < n // 10 or i > n - n // 10) and scan.range_min < r < scan.range_max]
        self.front = min(near, default=scan.range_max)

    def on_cmd(self, cmd):
        self.last_cmd_t = self.get_clock().now()
        stop, slow = self.get_parameter('stop').value, self.get_parameter('slow').value
        if cmd.linear.x > 0 and self.front < slow:
            k = max(0.0, (self.front - stop) / max(1e-6, slow - stop))
            cmd.linear.x *= k
            if k == 0.0:
                cmd.angular.z = 1.0                      # اللف في المكان مسموح: خليه يخرج
                if not self.braking:
                    self.get_logger().warn(f'فرامل! حاجة على بعد {self.front:.2f} م')
            self.braking = k == 0.0
        self.pub.publish(cmd)

    def watchdog(self):
        if self.last_cmd_t and (self.get_clock().now() - self.last_cmd_t).nanoseconds > 5e8:
            self.pub.publish(Twist())


rclpy.init()
rclpy.spin(SafetyBrake())
`}};_.patrol={name:"دورية على نقط في المخزن",world:"warehouse",files:{"patrol.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

# الممرات بين الأرفف (بالمتر، من ركن المخزن). عدّلها وارسم دوريتك
WAYPOINTS = [(4.75, 0.8), (4.75, 2.9), (9.3, 2.9), (9.3, 5.15), (0.8, 5.15), (0.8, 0.8)]


class Patrol(Node):
    """لف على النقط بالترتيب، واستنى ثانية عند كل واحدة، وابدأ تاني.
    بيستخدم /odom بس: افتح RViz وعلّم Ground truth، وشوف الـ odometry بتبعد عن الحقيقة شوية بشوية.
    في آخر اللفة الأولى ممكن يحك في رف: ده الـ drift، وحله الخريطة (SLAM، الجزء 14)."""
    def __init__(self):
        super().__init__('patrol')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.i, self.wait_until, self.laps = 0, 0.0, 0

    def on_odom(self, m):
        now = self.get_clock().now().nanoseconds / 1e9
        cmd = Twist()
        if now < self.wait_until:
            self.pub.publish(cmd); return
        p, q = m.pose.pose.position, m.pose.pose.orientation
        th = 2 * math.atan2(q.z, q.w)
        gx, gy = WAYPOINTS[self.i]
        d = math.hypot(gx - p.x, gy - p.y)
        if d < 0.08:
            self.get_logger().info(f'نقطة {self.i + 1} ({gx}, {gy}) ✓')
            self.i = (self.i + 1) % len(WAYPOINTS)
            if self.i == 0:
                self.laps += 1; self.get_logger().info(f'خلصت لفة {self.laps}')
            self.wait_until = now + 1.0
            self.pub.publish(cmd); return
        e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
        cmd.angular.z = max(-1.5, min(1.5, 2.5 * e))
        cmd.linear.x = min(0.22, 0.6 * d) if abs(e) < 0.25 else 0.0     # لف الأول، وبعدين امشي
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Patrol())
`}};_.action={name:"Action: «روح لنقطة» بـ feedback وإلغاء",world:"empty",files:{"goto_server.py":`import math
import time
import rclpy
from rclpy.node import Node
from rclpy.action import ActionServer, CancelResponse
from nav2_msgs.action import NavigateToPose
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist


class GoToServer(Node):
    """Action server بنفس واجهة Nav2 (NavigateToPose): ياخد نقطة، ويسوق لها،
    ويبعت feedback بالمسافة الباقية كل 0.2 ثانية، ويقبل الإلغاء."""
    def __init__(self):
        super().__init__('goto_server')
        self.pose = None
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        ActionServer(self, NavigateToPose, 'navigate_to_pose', self.execute,
                     cancel_callback=lambda goal: CancelResponse.ACCEPT)

    def on_odom(self, m):
        self.pose = m.pose.pose

    def execute(self, goal_handle):
        gx, gy = goal_handle.request.pose.pose.position.x, goal_handle.request.pose.pose.position.y
        self.get_logger().info(f'هدف جديد: ({gx:.1f}, {gy:.1f})')
        t0 = time.time()
        while True:
            if goal_handle.is_cancel_requested:
                self.pub.publish(Twist()); goal_handle.canceled()
                self.get_logger().warn('اتلغى'); return NavigateToPose.Result()
            p, q = self.pose.position, self.pose.orientation
            th = 2 * math.atan2(q.z, q.w); d = math.hypot(gx - p.x, gy - p.y)
            if d < 0.05:
                break
            e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
            cmd = Twist(); cmd.angular.z = max(-2.0, min(2.0, 3.0 * e))
            cmd.linear.x = min(0.22, 0.8 * d) if abs(e) < 0.3 else 0.0
            self.pub.publish(cmd)
            fb = NavigateToPose.Feedback(); fb.distance_remaining = d; fb.navigation_time = time.time() - t0
            goal_handle.publish_feedback(fb)
            time.sleep(0.2)                           # الدنيا بتكمل وإحنا مستنيين
        self.pub.publish(Twist()); goal_handle.succeed()
        return NavigateToPose.Result()


rclpy.init()
rclpy.spin(GoToServer())
`,"mission.py":`import rclpy
from rclpy.node import Node
from rclpy.action import ActionClient
from nav2_msgs.action import NavigateToPose

STATUS = {4: 'وصل ✓', 5: 'اتلغى ✗', 6: 'فشل'}


class Mission(Node):
    """بيبعت 3 أهداف ورا بعض. التاني بيتلغي بعد 3 ثواني عشان تشوف الإلغاء.
    جرّب في التيرمنال: ros2 action list"""
    def __init__(self):
        super().__init__('mission')
        self.client = ActionClient(self, NavigateToPose, 'navigate_to_pose')
        self.goals = [(4.5, 1.0), (4.5, 4.5), (1.0, 4.5)]
        self.i, self.last_print = 0, -1.0
        self.create_timer(1.0, self.start)            # استنى الـ server يظهر

    def start(self):
        if self.i == 0 and self.client.server_is_ready() and not hasattr(self, 'started'):
            self.started = True; self.send_next()

    def send_next(self):
        if self.i >= len(self.goals):
            self.get_logger().info('المهمة خلصت'); return
        g = NavigateToPose.Goal()
        g.pose.header.frame_id = 'odom'
        g.pose.pose.position.x, g.pose.pose.position.y = self.goals[self.i]
        self.client.send_goal_async(g, feedback_callback=self.on_feedback).add_done_callback(self.on_accepted)

    def on_accepted(self, future):
        self.handle = future.result()
        self.handle.get_result_async().add_done_callback(self.on_result)
        if self.i == 1:                                # الهدف التاني: الغيه بعد 3 ثواني
            self.cancel_timer = self.create_timer(3.0, self.cancel_now)

    def cancel_now(self):
        self.cancel_timer.cancel()
        self.get_logger().warn('بلغي الهدف التاني…')
        self.handle.cancel_goal_async()

    def on_feedback(self, msg):
        t = msg.feedback.navigation_time
        if t - self.last_print >= 1.0:
            self.last_print = t
            self.get_logger().info(f'هدف {self.i + 1}: باقي {msg.feedback.distance_remaining:.2f} م')

    def on_result(self, future):
        self.get_logger().info(f'هدف {self.i + 1}: {STATUS.get(future.result().status, future.result().status)}')
        self.i += 1; self.last_print = -1.0
        self.send_next()


rclpy.init()
rclpy.spin(Mission())
`}};_.mecanum={name:"Mecanum: امشي جنب ومايل ولف حوالين نقطة",world:"empty",robot:"mecanum",plots:["/odom.twist.twist.linear.x","/odom.twist.twist.linear.y"],files:{"mecanum_moves.py":`import math
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Twist
from nav_msgs.msg import Odometry

LX, LY = 0.10, 0.12            # نص طول ونص عرض الشاسيه (م)
V = 0.25                       # السرعة (م/ث)
R = 0.8                        # نص قطر الدايرة في المرحلة الأخيرة

# (الاسم، vx، vy، ω، المدة بالثواني) — vx لقدام، vy لشمال، والاتجاه (yaw) ثابت إلا في الدايرة
PLAN = [('قدام متر', V, 0, 0, 4), ('شمال متر (جنب!)', 0, V, 0, 4), ('ورا متر', -V, 0, 0, 4), ('يمين متر', 0, -V, 0, 4),
        ('مايل 45°', V * 0.7071, V * 0.7071, 0, 6),
        ('لف حوالين نقطة وانت باصص لها', 0, V, -V / R, 2 * math.pi * R / V)]


def wheels(vx, vy, w):
    k = LX + LY
    return [vx - vy - k * w, vx + vy + k * w, vx + vy - k * w, vx - vy + k * w]   # FL FR RL RR


class Mecanum(Node):
    def __init__(self):
        super().__init__('mecanum_moves')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.pose = (0.0, 0.0, 0.0); self.i = -1; self.t0 = 0.0
        self.create_timer(0.05, self.tick)

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def tick(self):
        now = self.get_clock().now().nanoseconds / 1e9
        if self.i >= len(PLAN):
            self.pub.publish(Twist()); return
        if self.i < 0 or now - self.t0 >= PLAN[self.i][4]:
            x, y, th = self.pose
            if self.i >= 0:
                self.get_logger().info(f'  خلص: x={x:.2f} y={y:.2f} yaw={math.degrees(th):.0f}°')
            self.i += 1; self.t0 = now
            if self.i >= len(PLAN):
                self.pub.publish(Twist()); self.get_logger().info('خلصت الخطة: افتح RViz وقارن الـ odometry بالحقيقة'); return
            name, vx, vy, w, _ = PLAN[self.i]
            fl, fr, rl, rr = wheels(vx, vy, w)
            self.get_logger().info(f'{name}: العجل FL {fl:+.2f}  FR {fr:+.2f}  RL {rl:+.2f}  RR {rr:+.2f} m/s')
        _, vx, vy, w, _ = PLAN[self.i]
        cmd = Twist(); cmd.linear.x, cmd.linear.y, cmd.angular.z = float(vx), float(vy), float(w)
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Mecanum())
`}};_.ekf={name:"EKF: odometry + gyro + LiDAR على خريطة معروفة",world:"empty",plots:["/ekf/error.data","/odom_error.data"],files:{"ekf_localizer.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry, Path
from sensor_msgs.msg import Imu, LaserScan
from geometry_msgs.msg import Twist, PoseStamped
from std_msgs.msg import Float64
from rclpy.qos import qos_profile_sensor_data

ROOM = 6.0                       # الأوضة 6 × 6 متر: الخريطة المعروفة (4 حيطان)
LIDAR_X = -0.032                 # الليدار ورا مركز الروبوت بـ 3.2 سم
BEAMS = range(0, 360, 30)        # هنستخدم 12 شعاع بس من الـ 360
GOALS = [(4.5, 1.5), (4.5, 4.5), (1.5, 4.5), (1.5, 1.5)] * 2


def ray_to_walls(ox, oy, a):
    """المسافة من (ox, oy) في اتجاه a لحد أقرب حيطة في الأوضة."""
    c, s, best = math.cos(a), math.sin(a), 99.0
    if c > 1e-9: best = min(best, (ROOM - ox) / c)
    if c < -1e-9: best = min(best, -ox / c)
    if s > 1e-9: best = min(best, (ROOM - oy) / s)
    if s < -1e-9: best = min(best, -oy / s)
    return best


class EKF(Node):
    """الحالة X = (x, y, θ). التوقع: من سرعة العجل والـ gyro. التصحيح: كل شعاع ليزر = مسافة لحيطة معروفة."""
    def __init__(self):
        super().__init__('ekf_localizer')
        self.X = None; self.P = np.diag([0.01, 0.01, 0.01])
        self.v = 0.0; self.w = 0.0; self.t = None; self.truth = None; self.odom = None; self.g = 0
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(Imu, '/imu', self.on_imu, 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)   # الليدار BEST_EFFORT
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)   # للمقارنة بس
        self.cmd = self.create_publisher(Twist, '/cmd_vel', 10)
        self.path_pub = self.create_publisher(Path, '/ekf/path', 10)
        self.e_ekf = self.create_publisher(Float64, '/ekf/error', 10); self.e_odom = self.create_publisher(Float64, '/odom_error', 10)
        self.path = Path(); self.path.header.frame_id = 'odom'
        self.create_timer(0.05, self.predict)
        self.create_timer(1.0, self.report)
        self.t0 = self.get_clock().now().nanoseconds / 1e9

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.odom = (p.x, p.y)
        self.v = m.twist.twist.linear.x                       # السرعة من العجل
        if self.X is None: self.X = np.array([p.x, p.y, 2 * math.atan2(q.z, q.w)])   # البداية معروفة

    def on_imu(self, m): self.w = m.angular_velocity.z      # اللف من الـ gyro (أدق من فرق العجلتين)
    def on_truth(self, m): self.truth = (m.pose.pose.position.x, m.pose.pose.position.y)

    def predict(self):
        if self.X is None: return
        now = self.get_clock().now().nanoseconds / 1e9; dt = 0.05 if self.t is None else now - self.t; self.t = now
        x, y, th = self.X; v, w = self.v, self.w
        self.X = np.array([x + v * dt * math.cos(th), y + v * dt * math.sin(th), th + w * dt])
        F = np.array([[1, 0, -v * dt * math.sin(th)], [0, 1, v * dt * math.cos(th)], [0, 0, 1]])
        Q = np.diag([(0.05 * v * dt) ** 2 + 1e-6, (0.05 * v * dt) ** 2 + 1e-6, (0.02 * dt) ** 2 + 1e-7])
        self.P = F @ self.P @ F.T + Q
        self.drive()

    def h(self, X, a):                                         # المسافة اللي المفروض الليزر يقيسها
        ox, oy = X[0] + LIDAR_X * math.cos(X[2]), X[1] + LIDAR_X * math.sin(X[2])
        return ray_to_walls(ox, oy, X[2] + a)

    def on_scan(self, m):
        if self.X is None: return
        used = 0
        for deg in BEAMS:
            i = int(round(math.radians(deg) / m.angle_increment)) % len(m.ranges); z = m.ranges[i]
            if not math.isfinite(z): continue                  # أبعد من مدى الليدار
            a = m.angle_min + i * m.angle_increment
            zhat = self.h(self.X, a)
            H = np.array([(self.h(self.X + d, a) - zhat) / 1e-4 for d in np.eye(3) * 1e-4])   # Jacobian بالأرقام
            S = H @ self.P @ H + 0.03 ** 2
            if (z - zhat) ** 2 / S > 9: continue               # gating: قياس غريب (حاجة مش على الخريطة)
            K = self.P @ H / S
            self.X = self.X + K * (z - zhat); self.P = (np.eye(3) - np.outer(K, H)) @ self.P; used += 1
        self.g += used

    def drive(self):
        if not GOALS: self.cmd.publish(Twist()); return
        gx, gy = GOALS[0]; x, y, th = self.X; d = math.hypot(gx - x, gy - y)
        if d < 0.1: GOALS.pop(0); return
        e = (math.atan2(gy - y, gx - x) - th + math.pi) % (2 * math.pi) - math.pi
        c = Twist(); c.linear.x = min(0.22, 0.6 * d) if abs(e) < 0.4 else 0.0; c.angular.z = max(-1.5, min(1.5, 2.5 * e)); self.cmd.publish(c)

    def report(self):
        if self.truth is None or self.X is None: return
        ee = math.dist(self.truth, self.X[:2]); eo = math.dist(self.truth, self.odom)
        self.e_ekf.publish(Float64(data=ee)); self.e_odom.publish(Float64(data=eo))
        ps = PoseStamped(); ps.header.frame_id = 'odom'; ps.pose.position.x, ps.pose.position.y = float(self.X[0]), float(self.X[1])
        self.path.poses.append(ps); self.path_pub.publish(self.path)
        t = self.get_clock().now().nanoseconds / 1e9 - self.t0
        if int(round(t)) % 10 == 0:
            self.get_logger().info(f't={t:5.0f}s  غلط الـ odometry {eo * 100:5.1f} سم · غلط الـ EKF {ee * 100:4.1f} سم · σ={math.sqrt(self.P[0, 0]) * 100:.1f} سم · أشعة اتستخدمت {self.g}')


rclpy.init()
rclpy.spin(EKF())
`}};_.mcl={name:"Particle filter: الروبوت تايه في المتاهة ويلاقي نفسه",world:"maze",files:{"particle_filter.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist, Point
from visualization_msgs.msg import Marker
from rclpy.qos import qos_profile_sensor_data

# خريطة المتاهة (نفس حيطان العالم): كل حيطة (x1, y1, x2, y2)
WALLS = np.array([[0, 0, 6, 0], [6, 0, 6, 6], [6, 6, 0, 6], [0, 6, 0, 0], [1.5, 0, 1.5, 4.5], [3, 1.5, 3, 6],
                  [4.5, 0, 4.5, 4.5], [1.5, 4.5, 2.4, 4.5], [3.6, 1.5, 4.5, 1.5]], float)
N = 600                                   # عدد الجزيئات (particles)
BEAMS = np.radians(np.arange(0, 360, 30)) # 12 شعاع
RMAX, SIG = 3.5, 0.35                     # الليزر لحد 3.5 م، وبنسامح في 35 سم (الخريطة مش مظبوطة 100%)
rng = np.random.default_rng(7)


def cast(px, py, pa):
    """لكل particle ولكل شعاع: أقرب حيطة (vectorized بـ numpy). px, py, pa: (N,) → (N, 12)."""
    a = pa[:, None] + BEAMS[None, :]; dx, dy = np.cos(a), np.sin(a)
    x1, y1, x2, y2 = [WALLS[:, k][None, None, :] for k in range(4)]
    ex, ey = x2 - x1, y2 - y1; ox, oy = px[:, None, None], py[:, None, None]; dx3, dy3 = dx[..., None], dy[..., None]
    den = dx3 * ey - dy3 * ex; den = np.where(np.abs(den) < 1e-9, 1e-9, den)
    t = ((x1 - ox) * ey - (y1 - oy) * ex) / den; u = ((x1 - ox) * dy3 - (y1 - oy) * dx3) / den
    t = np.where((t > 0) & (u >= 0) & (u <= 1), t, np.inf)
    return np.minimum(t.min(axis=2), RMAX)


class MCL(Node):
    """Monte Carlo Localization: 400 تخمين في كل حتة في المتاهة. كل ما الروبوت يتحرك، كل تخمين يتحرك زيه.
    وكل scan: التخمين اللي الليزر بتاعه شبه الحقيقي ياخد وزن أكبر، ونعمل resampling."""
    def __init__(self):
        super().__init__('particle_filter')
        self.p = self.random_particles(N); self.last = None; self.truth = None; self.k = 0
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.create_subscription(Odometry, '/ground_truth/odom', lambda m: setattr(self, 'truth', (m.pose.pose.position.x, m.pose.pose.position.y)), 10)
        self.cmd = self.create_publisher(Twist, '/cmd_vel', 10); self.mk = self.create_publisher(Marker, '/particles', 10)
        self.front = 9.0; self.right = 9.0

    def random_particles(self, n):                         # أماكن عشوائية جوه المتاهة (مش لازقة في حيطة)
        out = []
        while len(out) < n:
            x, y = rng.uniform(0.2, 5.8, 2)
            if np.min(cast(np.array([x]), np.array([y]), np.array([0.0]))) > 0.18: out.append((x, y, rng.uniform(-math.pi, math.pi)))
        return np.array(out)

    def on_odom(self, m):                                  # motion model: حرّك كل particle بنفس حركة الـ odometry + ضوضا
        p, q = m.pose.pose.position, m.pose.pose.orientation; o = np.array([p.x, p.y, 2 * math.atan2(q.z, q.w)])
        if self.last is not None:
            d = o - self.last; c, s = math.cos(-self.last[2]), math.sin(-self.last[2])
            fwd, side, dth = c * d[0] - s * d[1], s * d[0] + c * d[1], (d[2] + math.pi) % (2 * math.pi) - math.pi
            if abs(fwd) + abs(dth) > 1e-4:
                n = len(self.p); th = self.p[:, 2]
                f = fwd + rng.normal(0, 0.03 * abs(fwd) + 0.002, n); r = dth + rng.normal(0, 0.05 * abs(dth) + 0.003, n)
                self.p[:, 0] += f * np.cos(th) - side * np.sin(th); self.p[:, 1] += f * np.sin(th) + side * np.cos(th); self.p[:, 2] += r
        self.last = o
        self.drive()

    def on_scan(self, m):
        n = len(m.ranges); idx = (np.round(BEAMS / m.angle_increment).astype(int)) % n
        z = np.array([m.ranges[i] for i in idx]); z = np.where(np.isfinite(z), z, RMAX)
        self.front, self.right = float(min(z[0], z[1], z[11])), float(min(z[8], z[9]))
        zhat = cast(self.p[:, 0] - 0.032 * np.cos(self.p[:, 2]), self.p[:, 1] - 0.032 * np.sin(self.p[:, 2]), self.p[:, 2])
        logw = -0.5 * np.sum(np.minimum(((zhat - z) / SIG) ** 2, 9.0), axis=1)          # الشبه بين الليزر المتوقع والحقيقي
        inside = (self.p[:, 0] > 0) & (self.p[:, 0] < 6) & (self.p[:, 1] > 0) & (self.p[:, 1] < 6)
        logw = np.where(inside, logw, -1e9); w = np.exp(logw - logw.max()); w /= w.sum()
        neff = 1.0 / np.sum(w ** 2)
        if neff < len(self.p) / 3:                                                     # low-variance resampling
            pos = (rng.random() + np.arange(len(self.p))) / len(self.p); self.p = self.p[np.searchsorted(np.cumsum(w), pos)].copy()
            self.p[:12] = self.random_particles(12)                                    # 2% عشوائي: لو كان غلطان يلحق يصلّح
            w = np.full(len(self.p), 1.0 / len(self.p))
        est = np.average(self.p[:, :2], axis=0, weights=w); spread = float(np.sqrt(np.average(np.sum((self.p[:, :2] - est) ** 2, axis=1), weights=w)))
        self.k += 1
        if self.k % 10 == 0 and self.truth:
            err = math.dist(est, self.truth)
            self.get_logger().info(f'scan {self.k:3d}: التخمين ({est[0]:.2f}, {est[1]:.2f}) · الانتشار {spread:.2f} م · البعد عن الحقيقة {err:.2f} م' + ('  ✓ لقيت نفسي' if spread < 0.3 and err < 0.3 else '') + f'  [الحقيقة ({self.truth[0]:.2f}, {self.truth[1]:.2f})]')
        mk = Marker(); mk.header.frame_id = 'world'; mk.ns = 'pf'; mk.type = Marker.POINTS; mk.scale.x = 0.08
        mk.color.r, mk.color.g, mk.color.b, mk.color.a = 1.0, 0.4, 0.1, 1.0; mk.points = [Point(x=float(a), y=float(b)) for a, b in self.p[:, :2]]
        self.mk.publish(mk)

    def drive(self):                                       # تتبّع الحيطة اللي على اليمين عشان يلف في المتاهة
        c = Twist()
        if self.front < 0.45: c.angular.z = 1.2
        else: c.linear.x = 0.18; c.angular.z = max(-0.8, min(0.8, 2.0 * (0.45 - self.right)))
        self.cmd.publish(c)


rclpy.init()
rclpy.spin(MCL())
`}};_.mapping={name:"خريطة occupancy grid من الليزر",world:"warehouse",files:{"mapper.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from nav_msgs.msg import Odometry, OccupancyGrid, Path
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import PoseStamped

RES = 0.05                                   # كل خانة 5 × 5 سم
W, H = 220, 180                              # 11 × 9 متر (المخزن 10 × 8 وحواليه هامش)
OX, OY = -0.5, -0.5                          # ركن الخريطة
L_OCC, L_FREE, L_MAX = 0.85, -0.4, 4.0       # log-odds: «اتخبط هنا» و«عدّى من هنا»


def scan_points(m, step=2):
    """الـ scan → (زوايا، مسافات) للأشعة اللي رجعت."""
    a = m.angle_min + np.arange(len(m.ranges)) * m.angle_increment
    r = np.array(m.ranges)
    ok = np.isfinite(r) & (r > m.range_min)
    return a[ok][::step], r[ok][::step]


def update_grid(L, x, y, th, ang, rng, lidar_x=-0.032):
    """occupancy grid: كل شعاع = الخانات اللي عدّى فيها فاضية، والخانة اللي خبط فيها مشغولة."""
    ox, oy = x + lidar_x * math.cos(th), y + lidar_x * math.sin(th)
    for a, r in zip(ang, rng):
        t = np.arange(0, r - RES, RES)
        fx = ((ox + t * math.cos(th + a) - OX) / RES).astype(int); fy = ((oy + t * math.sin(th + a) - OY) / RES).astype(int)
        ok = (fx >= 0) & (fx < W) & (fy >= 0) & (fy < H)
        L[fy[ok], fx[ok]] += L_FREE
        hx = int((ox + r * math.cos(th + a) - OX) / RES); hy = int((oy + r * math.sin(th + a) - OY) / RES)
        if 0 <= hx < W and 0 <= hy < H: L[hy, hx] += L_OCC
    np.clip(L, -L_MAX, L_MAX, out=L)


def grid_msg(L, seen, stamp_node):
    m = OccupancyGrid(); m.header.frame_id = 'map'; m.header.stamp = stamp_node.get_clock().now().to_msg()
    m.info.resolution = RES; m.info.width = W; m.info.height = H; m.info.origin.position.x = OX; m.info.origin.position.y = OY
    p = 1 - 1 / (1 + np.exp(L))                                  # log-odds → احتمال
    m.data = np.where(seen, (p * 100).astype(int), -1).ravel().tolist()
    return m


class Mapper(Node):
    """خريطة occupancy grid من الليزر ومكان الروبوت. المكان من /odom (فيه drift) أو من الحقيقة:
    ros2 param set /mapper use_truth true   ← وشوف الفرق في RViz (Map)"""
    def __init__(self):
        super().__init__('mapper')
        self.declare_parameter('use_truth', False)
        self.L = np.zeros((H, W)); self.seen = np.zeros((H, W), bool); self.pose = None; self.truth = None; self.n = 0
        self.create_subscription(Odometry, '/odom', lambda m: setattr(self, 'pose', m.pose.pose), 10)
        self.create_subscription(Odometry, '/ground_truth/odom', lambda m: setattr(self, 'truth', m.pose.pose), 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.pub = self.create_publisher(OccupancyGrid, '/map', 1)
        self.create_timer(2.0, lambda: self.pub.publish(grid_msg(self.L, self.seen, self)))

    def on_scan(self, m):
        P = self.truth if self.get_parameter('use_truth').value else self.pose
        if P is None: return
        th = 2 * math.atan2(P.orientation.z, P.orientation.w)
        ang, rng = scan_points(m)
        before = self.L.copy(); update_grid(self.L, P.position.x, P.position.y, th, ang, rng); self.seen |= self.L != before
        self.n += 1
        if self.n % 50 == 0:
            occ = int(np.sum(self.L > 1.0)); free = int(np.sum(self.L < -1.0))
            self.get_logger().info(f'scan {self.n}: {free} خانة فاضية و {occ} خانة حيطة (من {W * H})')


rclpy.init()
rclpy.spin(Mapper())
`,"driver.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

# بيلف في ممرات المخزن بالـ odometry (زي مثال الدورية). الخريطة بيعملها البرنامج التاني
WAYPOINTS = [(4.75, 0.8), (4.75, 2.9), (9.3, 2.9), (9.3, 5.15), (0.8, 5.15), (0.8, 0.8)]


class Driver(Node):
    def __init__(self):
        super().__init__('driver')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.i = 0

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        th = 2 * math.atan2(q.z, q.w); gx, gy = WAYPOINTS[self.i]; d = math.hypot(gx - p.x, gy - p.y)
        cmd = Twist()
        if d < 0.1:
            self.i = (self.i + 1) % len(WAYPOINTS); self.pub.publish(cmd); return
        e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
        cmd.angular.z = max(-1.5, min(1.5, 2.5 * e)); cmd.linear.x = min(0.22, 0.6 * d) if abs(e) < 0.25 else 0.0
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Driver())
`}};_.icp={name:"Scan matching (ICP): odometry من الليزر",world:"warehouse",plots:["/icp_error.data","/odom_error.data"],files:{"scan_matcher.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from nav_msgs.msg import Odometry, OccupancyGrid, Path
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import PoseStamped

from std_msgs.msg import Float64


def normals(dst):
    """اتجاه الحيطة عند كل نقطة: من النقطتين اللي جنبها في نفس الـ scan."""
    d = np.roll(dst, -1, 0) - np.roll(dst, 1, 0); L = np.hypot(d[:, 0], d[:, 1])
    n = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(L, 1e-9)[:, None]
    return n, (L > 1e-6) & (L < 0.15)                    # النقطتين لازم يكونوا قريبين (نفس الحيطة)


def icp(src, dst, T0, iters=20, reject=0.25):
    """ICP نقطة لخط (point-to-line): لف src وحرّكه عشان نقطه تقع على حيطان dst. T0 = (dx, dy, dθ) تخمين أولي من العجل."""
    x, y, t = T0; nrm, good = normals(dst); ok = np.zeros(len(src), bool)
    for _ in range(iters):
        c, s = math.cos(t), math.sin(t)
        P = src @ np.array([[c, s], [-s, c]]) + [x, y]
        d2 = ((P[:, None, :] - dst[None, :, :]) ** 2).sum(2)          # المسافة من كل نقطة لكل نقطة
        j = d2.argmin(1); ok = (d2[np.arange(len(P)), j] < reject ** 2) & good[j]
        if ok.sum() < 10: break
        n, q, p = nrm[j[ok]], dst[j[ok]], P[ok]
        r = ((p - q) * n).sum(1)                                        # البعد عن خط الحيطة
        J = np.stack([n[:, 0], n[:, 1], n[:, 1] * p[:, 0] - n[:, 0] * p[:, 1]], 1)
        dx, dy, dt = np.linalg.lstsq(J, -r, rcond=None)[0]
        c2, s2 = math.cos(dt), math.sin(dt); x, y = c2 * x - s2 * y + dx, s2 * x + c2 * y + dy; t += dt
        if abs(dt) < 1e-5 and math.hypot(dx, dy) < 1e-5: break
    return np.array([x, y, t]), ok.mean()


def to_pts(m, step=4):
    a = m.angle_min + np.arange(len(m.ranges)) * m.angle_increment; r = np.array(m.ranges); ok = np.isfinite(r)
    a, r = a[ok][::step], r[ok][::step]
    return np.stack([r * np.cos(a) - 0.032, r * np.sin(a)], 1)       # في إطار الروبوت (الليدار ورا بـ 3.2 سم)


def compose(a, b):
    c, s = math.cos(a[2]), math.sin(a[2]); return np.array([a[0] + c * b[0] - s * b[1], a[1] + s * b[0] + c * b[1], a[2] + b[2]])
def between(a, b):
    c, s = math.cos(a[2]), math.sin(a[2]); d = b[:2] - a[:2]; return np.array([c * d[0] + s * d[1], -s * d[0] + c * d[1], b[2] - a[2]])


class ScanOdom(Node):
    """odometry من الليزر: كل scan بيتركّب على اللي قبله بالـ ICP، والحركة بينهم بتتجمع."""
    def __init__(self):
        super().__init__('scan_matcher')
        self.prev = None; self.pose = None; self.odom = None; self.odom_prev = None; self.truth = None; self.n = 0; self.t0 = None
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', lambda m: setattr(self, 'truth', np.array([m.pose.pose.position.x, m.pose.pose.position.y])), 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.path_pub = self.create_publisher(Path, '/icp/path', 10); self.path = Path(); self.path.header.frame_id = 'odom'
        self.e1 = self.create_publisher(Float64, '/icp_error', 10); self.e2 = self.create_publisher(Float64, '/odom_error', 10)

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation; self.odom = np.array([p.x, p.y, 2 * math.atan2(q.z, q.w)])
        if self.pose is None: self.pose = self.odom.copy()

    def on_scan(self, m):
        if self.odom is None: return
        cur = to_pts(m, 4); full = to_pts(m, 1)
        if self.prev is not None:
            guess = between(self.odom_prev, self.odom)                   # التخمين الأولي من العجل
            T, fit = icp(cur, self.prev, guess)
            self.pose = compose(self.pose, T if fit > 0.5 else guess)    # لو الـ ICP ماركبش: صدّق العجل
        self.prev, self.odom_prev = full, self.odom.copy(); self.n += 1     # المرة الجاية بنركّب على الـ scan ده كله
        if self.truth is not None and self.n % 5 == 0:
            ei, eo = np.linalg.norm(self.pose[:2] - self.truth), np.linalg.norm(self.odom[:2] - self.truth)
            self.e1.publish(Float64(data=float(ei))); self.e2.publish(Float64(data=float(eo)))
            ps = PoseStamped(); ps.header.frame_id = 'odom'; ps.pose.position.x, ps.pose.position.y = float(self.pose[0]), float(self.pose[1]); self.path.poses.append(ps); self.path_pub.publish(self.path)
            if self.n % 100 == 0:
                self.get_logger().info(f'scan {self.n}: غلط العجل {eo * 100:5.1f} سم · غلط الـ ICP {ei * 100:5.1f} سم')


rclpy.init()
rclpy.spin(ScanOdom())
`,"driver.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

# بيلف في ممرات المخزن بالـ odometry (زي مثال الدورية). الخريطة بيعملها البرنامج التاني
WAYPOINTS = [(4.75, 0.8), (4.75, 2.9), (9.3, 2.9), (9.3, 5.15), (0.8, 5.15), (0.8, 0.8)]


class Driver(Node):
    def __init__(self):
        super().__init__('driver')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.i = 0

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        th = 2 * math.atan2(q.z, q.w); gx, gy = WAYPOINTS[self.i]; d = math.hypot(gx - p.x, gy - p.y)
        cmd = Twist()
        if d < 0.1:
            self.i = (self.i + 1) % len(WAYPOINTS); self.pub.publish(cmd); return
        e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
        cmd.angular.z = max(-1.5, min(1.5, 2.5 * e)); cmd.linear.x = min(0.22, 0.6 * d) if abs(e) < 0.25 else 0.0
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Driver())
`}};_.slam={name:"SLAM صغير: خريطة ومكان مع بعض",world:"warehouse",plots:["/slam_error.data","/odom_error.data"],files:{"tiny_slam.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from nav_msgs.msg import Odometry, OccupancyGrid, Path
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import PoseStamped

RES = 0.05                                   # كل خانة 5 × 5 سم
W, H = 220, 180                              # 11 × 9 متر (المخزن 10 × 8 وحواليه هامش)
OX, OY = -0.5, -0.5                          # ركن الخريطة
L_OCC, L_FREE, L_MAX = 0.85, -0.4, 4.0       # log-odds: «اتخبط هنا» و«عدّى من هنا»


def scan_points(m, step=2):
    """الـ scan → (زوايا، مسافات) للأشعة اللي رجعت."""
    a = m.angle_min + np.arange(len(m.ranges)) * m.angle_increment
    r = np.array(m.ranges)
    ok = np.isfinite(r) & (r > m.range_min)
    return a[ok][::step], r[ok][::step]


def update_grid(L, x, y, th, ang, rng, lidar_x=-0.032):
    """occupancy grid: كل شعاع = الخانات اللي عدّى فيها فاضية، والخانة اللي خبط فيها مشغولة."""
    ox, oy = x + lidar_x * math.cos(th), y + lidar_x * math.sin(th)
    for a, r in zip(ang, rng):
        t = np.arange(0, r - RES, RES)
        fx = ((ox + t * math.cos(th + a) - OX) / RES).astype(int); fy = ((oy + t * math.sin(th + a) - OY) / RES).astype(int)
        ok = (fx >= 0) & (fx < W) & (fy >= 0) & (fy < H)
        L[fy[ok], fx[ok]] += L_FREE
        hx = int((ox + r * math.cos(th + a) - OX) / RES); hy = int((oy + r * math.sin(th + a) - OY) / RES)
        if 0 <= hx < W and 0 <= hy < H: L[hy, hx] += L_OCC
    np.clip(L, -L_MAX, L_MAX, out=L)


def grid_msg(L, seen, stamp_node):
    m = OccupancyGrid(); m.header.frame_id = 'map'; m.header.stamp = stamp_node.get_clock().now().to_msg()
    m.info.resolution = RES; m.info.width = W; m.info.height = H; m.info.origin.position.x = OX; m.info.origin.position.y = OY
    p = 1 - 1 / (1 + np.exp(L))                                  # log-odds → احتمال
    m.data = np.where(seen, (p * 100).astype(int), -1).ravel().tolist()
    return m
from std_msgs.msg import Float64


class TinySLAM(Node):
    """SLAM صغير: كل scan بيتركّب على الخريطة اللي اتعملت لحد دلوقتي (correlative scan matching)،
    وبعدين الخريطة بتتحدّث بالمكان المصحّح. الخريطة بتصلّح المكان، والمكان بيبني الخريطة."""
    def __init__(self):
        super().__init__('tiny_slam')
        self.L = np.zeros((H, W)); self.seen = np.zeros((H, W), bool); self.pose = None; self.odom = None; self.odom_prev = None; self.truth = None; self.n = 0
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', lambda m: setattr(self, 'truth', np.array([m.pose.pose.position.x, m.pose.pose.position.y])), 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.pub = self.create_publisher(OccupancyGrid, '/map', 1); self.path_pub = self.create_publisher(Path, '/slam/path', 10)
        self.path = Path(); self.path.header.frame_id = 'odom'
        self.e1 = self.create_publisher(Float64, '/slam_error', 10); self.e2 = self.create_publisher(Float64, '/odom_error', 10)
        self.create_timer(2.0, lambda: self.pub.publish(grid_msg(self.L, self.seen, self)))
        # كل التوليفات اللي هنجربها حوالين التخمين: ±10 سم و ±3°
        dx = np.arange(-0.1, 0.101, 0.025); dth = np.radians(np.arange(-3, 3.1, 1.0))
        self.cand = np.array([(a, b, c) for a in dx for b in dx for c in dth])

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation; self.odom = np.array([p.x, p.y, 2 * math.atan2(q.z, q.w)])
        if self.pose is None: self.pose = self.odom.copy(); self.odom_prev = self.odom.copy()

    def match(self, guess, ang, rng):
        """جرّب كل التوليفات، واختار اللي نقط الليزر بتاعتها بتقع على حيطان أكتر في الخريطة."""
        C = guess + self.cand
        ox = C[:, 0:1] - 0.032 * np.cos(C[:, 2:3]); oy = C[:, 1:2] - 0.032 * np.sin(C[:, 2:3])
        ex = ((ox + rng * np.cos(C[:, 2:3] + ang) - OX) / RES).astype(int).clip(0, W - 1)
        ey = ((oy + rng * np.sin(C[:, 2:3] + ang) - OY) / RES).astype(int).clip(0, H - 1)
        score = self.L[ey, ex].sum(1)
        return C[score.argmax()]

    def on_scan(self, m):
        if self.odom is None: return
        c, s = math.cos(self.odom_prev[2]), math.sin(self.odom_prev[2]); d = self.odom - self.odom_prev
        step = np.array([c * d[0] + s * d[1], -s * d[0] + c * d[1], d[2]])                   # الحركة من العجل
        c, s = math.cos(self.pose[2]), math.sin(self.pose[2])
        guess = self.pose + [c * step[0] - s * step[1], s * step[0] + c * step[1], step[2]]
        self.odom_prev = self.odom.copy()
        ang, rng = scan_points(m)
        self.pose = self.match(guess, ang, rng) if self.n > 10 else guess                  # أول ثانيتين: لسه مفيش خريطة
        before = self.L.copy(); update_grid(self.L, *self.pose, ang, rng); self.seen |= self.L != before
        self.n += 1
        if self.truth is not None and self.n % 5 == 0:
            es, eo = np.linalg.norm(self.pose[:2] - self.truth), np.linalg.norm(self.odom[:2] - self.truth)
            self.e1.publish(Float64(data=float(es))); self.e2.publish(Float64(data=float(eo)))
            ps = PoseStamped(); ps.header.frame_id = 'odom'; ps.pose.position.x, ps.pose.position.y = float(self.pose[0]), float(self.pose[1]); self.path.poses.append(ps); self.path_pub.publish(self.path)
            if self.n % 100 == 0:
                self.get_logger().info(f'scan {self.n}: غلط الـ odometry {eo * 100:5.1f} سم · غلط الـ SLAM {es * 100:5.1f} سم')


rclpy.init()
rclpy.spin(TinySLAM())
`,"driver.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

# بيلف في ممرات المخزن بالـ odometry (زي مثال الدورية). الخريطة بيعملها البرنامج التاني
WAYPOINTS = [(4.75, 0.8), (4.75, 2.9), (9.3, 2.9), (9.3, 5.15), (0.8, 5.15), (0.8, 0.8)]


class Driver(Node):
    def __init__(self):
        super().__init__('driver')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.i = 0

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        th = 2 * math.atan2(q.z, q.w); gx, gy = WAYPOINTS[self.i]; d = math.hypot(gx - p.x, gy - p.y)
        cmd = Twist()
        if d < 0.1:
            self.i = (self.i + 1) % len(WAYPOINTS); self.pub.publish(cmd); return
        e = (math.atan2(gy - p.y, gx - p.x) - th + math.pi) % (2 * math.pi) - math.pi
        cmd.angular.z = max(-1.5, min(1.5, 2.5 * e)); cmd.linear.x = min(0.22, 0.6 * d) if abs(e) < 0.25 else 0.0
        self.pub.publish(cmd)


rclpy.init()
rclpy.spin(Driver())
`}};_.astar={name:"A* و pure pursuit في المخزن",world:"warehouse",files:{"astar_planner.py":`import math
import heapq
import time
import numpy as np
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry, Path, OccupancyGrid
from geometry_msgs.msg import Twist, PoseStamped

RES = 0.1                                    # كل خانة 10 سم
W, H = 100, 80                               # المخزن 10 × 8 متر
SHELVES = [[1.5, 1.5, 2.5, 0.6], [1.5, 3.7, 2.5, 0.6], [1.5, 5.9, 2.5, 0.6], [5.5, 1.5, 3, 0.6], [5.5, 3.7, 3, 0.6], [5.5, 5.9, 3, 0.6]]
ROBOT_R = 0.12                               # نص قطر الروبوت
LETHAL = 254


def static_map(barrels=True):
    """الخريطة: الحيطان والأرفف (والبراميل لو barrels=True). 1 = مشغول."""
    occ = np.zeros((H, W), bool); occ[0, :] = occ[-1, :] = occ[:, 0] = occ[:, -1] = True
    for x, y, w, h in SHELVES: occ[int(y / RES):int(np.ceil((y + h) / RES)), int(x / RES):int(np.ceil((x + w) / RES))] = True
    if barrels:
        yy, xx = np.mgrid[0:H, 0:W] * RES + RES / 2
        for cx, cy, r in [[4.8, 4.0, 0.15], [9.0, 0.8, 0.2], [0.6, 7.2, 0.2]]: occ |= (xx - cx) ** 2 + (yy - cy) ** 2 < r * r
    return occ


def inflate(occ):
    """costmap: المشغول 254، واللي أقرب من نص قطر الروبوت 253، وبعدين التكلفة بتقل مع البعد (زي Nav2)."""
    d = np.where(occ, 0.0, 99.0); step = np.array([[1, 1.414, 1], [1.414, 0, 1.414], [1, 1.414, 1]]) * RES
    for _ in range(8):                                         # مسافة لأقرب حاجة لحد 80 سم (تقريب)
        p = np.pad(d, 1, constant_values=99.0)
        d = np.minimum.reduce([p[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx] + step[dy + 1, dx + 1] for dy in (-1, 0, 1) for dx in (-1, 0, 1)])
    cost = np.where(d <= ROBOT_R, 253, (252 * np.exp(-6.0 * (d - ROBOT_R))).astype(int))
    cost[occ] = LETHAL
    return cost


def astar(cost, start, goal, use_h=True):
    """A* على الخانات (8 اتجاهات). use_h=False = Dijkstra. بيرجّع (المسار بالمتر، عدد الخانات اللي فتحها)."""
    sx, sy = int(start[0] / RES), int(start[1] / RES); gx, gy = int(goal[0] / RES), int(goal[1] / RES)
    if cost[gy, gx] >= 253: return None, 0
    g = {(sx, sy): 0.0}; came = {}; openq = [(0.0, sx, sy)]; done = set()
    while openq:
        _, x, y = heapq.heappop(openq)
        if (x, y) in done: continue
        done.add((x, y))
        if (x, y) == (gx, gy): break
        for dx, dy, step in ((1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)):
            nx, ny = x + dx, y + dy
            if not (0 <= nx < W and 0 <= ny < H) or cost[ny, nx] >= 253: continue
            ng = g[(x, y)] + step * (1 + cost[ny, nx] / 50.0)          # الخانات القريبة من الحاجات أغلى
            if ng < g.get((nx, ny), 1e18):
                g[(nx, ny)] = ng; came[(nx, ny)] = (x, y)
                h = math.hypot(gx - nx, gy - ny) if use_h else 0.0
                heapq.heappush(openq, (ng + h, nx, ny))
    if (gx, gy) not in came and (gx, gy) != (sx, sy): return None, len(done)
    path, c = [], (gx, gy)
    while c != (sx, sy): path.append(c); c = came[c]
    path.append((sx, sy)); path.reverse()
    return [((x + 0.5) * RES, (y + 0.5) * RES) for x, y in path], len(done)


def pure_pursuit(pose, path, look=0.35, vmax=0.2):
    """Pure pursuit: دوّر على نقطة على المسار على بعد look، ولف ناحيتها بقوس."""
    x, y, th = pose
    i = min(range(len(path)), key=lambda k: math.hypot(path[k][0] - x, path[k][1] - y))
    tgt = next((p for p in path[i:] if math.hypot(p[0] - x, p[1] - y) >= look), path[-1])
    dx, dy = tgt[0] - x, tgt[1] - y; lx = math.cos(th) * dx + math.sin(th) * dy; ly = -math.sin(th) * dx + math.cos(th) * dy
    if lx < 0.05 and abs(math.atan2(ly, lx)) > 0.8: return 0.0, 1.2 if ly > 0 else -1.2, i     # النقطة ورايا: لف الأول
    k = 2 * ly / max(lx * lx + ly * ly, 1e-6)                    # الانحناء
    v = vmax / (1 + 1.5 * abs(k)); return v, max(-1.5, min(1.5, v * k)), i


def path_msg(pts, frame='odom'):
    m = Path(); m.header.frame_id = frame
    for x, y in pts:
        ps = PoseStamped(); ps.header.frame_id = frame; ps.pose.position.x, ps.pose.position.y = float(x), float(y); m.poses.append(ps)
    return m


def grid_msg(cost):
    m = OccupancyGrid(); m.header.frame_id = 'map'; m.info.resolution = RES; m.info.width = W; m.info.height = H
    m.data = np.where(cost >= 253, 100, (cost / 253 * 60).astype(int)).ravel().tolist(); return m


GOALS = [(9.3, 7.2), (4.75, 2.9), (0.6, 0.6)]


class Planner(Node):
    """A* على خريطة المخزن، وبعدين pure pursuit يمشي على المسار. لكل هدف بيقارن A* بـ Dijkstra."""
    def __init__(self):
        super().__init__('astar_planner')
        self.cost = inflate(static_map()); self.pose = None; self.path = None; self.i = 0
        self.cmd = self.create_publisher(Twist, '/cmd_vel', 10); self.plan_pub = self.create_publisher(Path, '/plan', 10)
        self.map_pub = self.create_publisher(OccupancyGrid, '/costmap', 1)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_timer(0.1, self.control); self.create_timer(3.0, lambda: self.map_pub.publish(grid_msg(self.cost)))

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation; self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def plan(self):
        goal = GOALS[self.i]
        self.path, n_a = astar(self.cost, self.pose, goal)
        _, n_d = astar(self.cost, self.pose, goal, use_h=False)
        L = sum(math.dist(a, b) for a, b in zip(self.path, self.path[1:]))
        self.get_logger().info(f'هدف {self.i + 1} {goal}: مسار {L:.1f} م · A* فتح {n_a} خانة · Dijkstra فتح {n_d}')
        self.plan_pub.publish(path_msg(self.path))

    def control(self):
        if self.pose is None or self.i >= len(GOALS): return
        if self.path is None: self.plan()
        if math.dist(self.pose[:2], GOALS[self.i]) < 0.15:
            self.cmd.publish(Twist()); self.get_logger().info(f'وصلت للهدف {self.i + 1} ✓'); self.i += 1; self.path = None; return
        v, w, _ = pure_pursuit(self.pose, self.path)
        c = Twist(); c.linear.x, c.angular.z = v, w; self.cmd.publish(c)


rclpy.init()
rclpy.spin(Planner())
`}};_.nav2={name:"Nav2 صغير: costmap وإعادة تخطيط",world:"warehouse",files:{"mini_nav2.py":`import math
import heapq
import time
import numpy as np
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry, Path, OccupancyGrid
from geometry_msgs.msg import Twist, PoseStamped

from rclpy.action import ActionServer, CancelResponse
from rclpy.qos import qos_profile_sensor_data
from nav2_msgs.action import NavigateToPose
from sensor_msgs.msg import LaserScan
RES = 0.1                                    # كل خانة 10 سم
W, H = 100, 80                               # المخزن 10 × 8 متر
SHELVES = [[1.5, 1.5, 2.5, 0.6], [1.5, 3.7, 2.5, 0.6], [1.5, 5.9, 2.5, 0.6], [5.5, 1.5, 3, 0.6], [5.5, 3.7, 3, 0.6], [5.5, 5.9, 3, 0.6]]
ROBOT_R = 0.12                               # نص قطر الروبوت
LETHAL = 254


def static_map(barrels=True):
    """الخريطة: الحيطان والأرفف (والبراميل لو barrels=True). 1 = مشغول."""
    occ = np.zeros((H, W), bool); occ[0, :] = occ[-1, :] = occ[:, 0] = occ[:, -1] = True
    for x, y, w, h in SHELVES: occ[int(y / RES):int(np.ceil((y + h) / RES)), int(x / RES):int(np.ceil((x + w) / RES))] = True
    if barrels:
        yy, xx = np.mgrid[0:H, 0:W] * RES + RES / 2
        for cx, cy, r in [[4.8, 4.0, 0.15], [9.0, 0.8, 0.2], [0.6, 7.2, 0.2]]: occ |= (xx - cx) ** 2 + (yy - cy) ** 2 < r * r
    return occ


def inflate(occ):
    """costmap: المشغول 254، واللي أقرب من نص قطر الروبوت 253، وبعدين التكلفة بتقل مع البعد (زي Nav2)."""
    d = np.where(occ, 0.0, 99.0); step = np.array([[1, 1.414, 1], [1.414, 0, 1.414], [1, 1.414, 1]]) * RES
    for _ in range(8):                                         # مسافة لأقرب حاجة لحد 80 سم (تقريب)
        p = np.pad(d, 1, constant_values=99.0)
        d = np.minimum.reduce([p[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx] + step[dy + 1, dx + 1] for dy in (-1, 0, 1) for dx in (-1, 0, 1)])
    cost = np.where(d <= ROBOT_R, 253, (252 * np.exp(-6.0 * (d - ROBOT_R))).astype(int))
    cost[occ] = LETHAL
    return cost


def astar(cost, start, goal, use_h=True):
    """A* على الخانات (8 اتجاهات). use_h=False = Dijkstra. بيرجّع (المسار بالمتر، عدد الخانات اللي فتحها)."""
    sx, sy = int(start[0] / RES), int(start[1] / RES); gx, gy = int(goal[0] / RES), int(goal[1] / RES)
    if cost[gy, gx] >= 253: return None, 0
    g = {(sx, sy): 0.0}; came = {}; openq = [(0.0, sx, sy)]; done = set()
    while openq:
        _, x, y = heapq.heappop(openq)
        if (x, y) in done: continue
        done.add((x, y))
        if (x, y) == (gx, gy): break
        for dx, dy, step in ((1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)):
            nx, ny = x + dx, y + dy
            if not (0 <= nx < W and 0 <= ny < H) or cost[ny, nx] >= 253: continue
            ng = g[(x, y)] + step * (1 + cost[ny, nx] / 50.0)          # الخانات القريبة من الحاجات أغلى
            if ng < g.get((nx, ny), 1e18):
                g[(nx, ny)] = ng; came[(nx, ny)] = (x, y)
                h = math.hypot(gx - nx, gy - ny) if use_h else 0.0
                heapq.heappush(openq, (ng + h, nx, ny))
    if (gx, gy) not in came and (gx, gy) != (sx, sy): return None, len(done)
    path, c = [], (gx, gy)
    while c != (sx, sy): path.append(c); c = came[c]
    path.append((sx, sy)); path.reverse()
    return [((x + 0.5) * RES, (y + 0.5) * RES) for x, y in path], len(done)


def pure_pursuit(pose, path, look=0.35, vmax=0.2):
    """Pure pursuit: دوّر على نقطة على المسار على بعد look، ولف ناحيتها بقوس."""
    x, y, th = pose
    i = min(range(len(path)), key=lambda k: math.hypot(path[k][0] - x, path[k][1] - y))
    tgt = next((p for p in path[i:] if math.hypot(p[0] - x, p[1] - y) >= look), path[-1])
    dx, dy = tgt[0] - x, tgt[1] - y; lx = math.cos(th) * dx + math.sin(th) * dy; ly = -math.sin(th) * dx + math.cos(th) * dy
    if lx < 0.05 and abs(math.atan2(ly, lx)) > 0.8: return 0.0, 1.2 if ly > 0 else -1.2, i     # النقطة ورايا: لف الأول
    k = 2 * ly / max(lx * lx + ly * ly, 1e-6)                    # الانحناء
    v = vmax / (1 + 1.5 * abs(k)); return v, max(-1.5, min(1.5, v * k)), i


def path_msg(pts, frame='odom'):
    m = Path(); m.header.frame_id = frame
    for x, y in pts:
        ps = PoseStamped(); ps.header.frame_id = frame; ps.pose.position.x, ps.pose.position.y = float(x), float(y); m.poses.append(ps)
    return m


def grid_msg(cost):
    m = OccupancyGrid(); m.header.frame_id = 'map'; m.info.resolution = RES; m.info.width = W; m.info.height = H
    m.data = np.where(cost >= 253, 100, (cost / 253 * 60).astype(int)).ravel().tolist(); return m


class MiniNav2(Node):
    """نسخة صغيرة من Nav2: action «navigate_to_pose»، و costmap فيها طبقتين (الخريطة + اللي الليزر شايفه)،
    و A* (global planner)، و pure pursuit (controller)، وإعادة تخطيط لو ظهرت حاجة على المسار.
    الخريطة القديمة مافيهاش البراميل: الروبوت هيكتشفها بالليزر."""
    def __init__(self):
        super().__init__('mini_nav2')
        self.static = static_map(barrels=False); self.seen = np.zeros((H, W), bool); self.cost = inflate(self.static)
        self.ob = np.zeros((H, W))                         # obstacle layer (log-odds): بيتعلّم ويتمسح
        near = self.static.copy()
        for _ in range(3): near = near | np.roll(near, 1, 0) | np.roll(near, -1, 0) | np.roll(near, 1, 1) | np.roll(near, -1, 1)
        self.near_static = near                            # 30 سم حوالين الخريطة: الليزر هنا = نفس الحيطة (الـ odometry مش مظبوطة)
        self.pose = None; self.dirty = False
        self.cmd = self.create_publisher(Twist, '/cmd_vel', 10); self.plan_pub = self.create_publisher(Path, '/plan', 10)
        self.map_pub = self.create_publisher(OccupancyGrid, '/global_costmap/costmap', 1)
        # مكان الروبوت على الخريطة: في Nav2 الحقيقي ده من AMCL (الجزء 13). هنا بناخده من الحقيقة عشان نركّز على التخطيط،
        # وجرّب تغيّره لـ '/odom': الـ drift هيخلّي الليزر يشوف الحيطان في أماكن غلط، والروبوت يتلخبط
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_odom, 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.create_timer(2.0, lambda: self.map_pub.publish(grid_msg(self.cost)))
        ActionServer(self, NavigateToPose, 'navigate_to_pose', self.execute, cancel_callback=lambda g: CancelResponse.ACCEPT)

    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation; self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def on_scan(self, m):                                # obstacle layer: الليزر بيعلّم الحاجات، وبيمسح اللي اتشالت
        if self.pose is None: return
        x, y, th = self.pose; r = np.array(m.ranges); a = m.angle_min + np.arange(len(r)) * m.angle_increment
        ok = np.isfinite(r) & (r < 2.5); r, a = r[ok][::3], a[ok][::3]
        for t in np.arange(0.15, 2.4, RES):                  # الخانات اللي الشعاع عدّى عليها: فاضية
            on = t < r - RES; fx = ((x + t * np.cos(th + a[on])) / RES).astype(int); fy = ((y + t * np.sin(th + a[on])) / RES).astype(int)
            inb = (fx >= 0) & (fx < W) & (fy >= 0) & (fy < H); self.ob[fy[inb], fx[inb]] -= 0.4
        hx = ((x + r * np.cos(th + a)) / RES).astype(int); hy = ((y + r * np.sin(th + a)) / RES).astype(int)
        inb = (hx >= 0) & (hx < W) & (hy >= 0) & (hy < H); self.ob[hy[inb], hx[inb]] += 1.2
        np.clip(self.ob, -2, 4, out=self.ob)
        new = (self.ob > 1.5) & ~self.near_static
        if (new != self.seen).sum() >= 2: self.seen = new; self.dirty = True

    def execute(self, gh):
        goal = (gh.request.pose.pose.position.x, gh.request.pose.pose.position.y); t0 = time.time()
        self.get_logger().info(f'هدف: {goal}')
        path, n = astar(self.cost, self.pose, goal)
        if path is None:
            self.get_logger().error('مفيش طريق!'); gh.abort(); return NavigateToPose.Result()
        self.plan_pub.publish(path_msg(path)); replans = 0
        while math.dist(self.pose[:2], goal) > 0.15:
            if gh.is_cancel_requested:
                self.cmd.publish(Twist()); gh.canceled(); return NavigateToPose.Result()
            if self.dirty:                                     # الليزر شاف حاجة جديدة: حدّث الـ costmap
                self.dirty = False; self.cost = inflate(self.static | self.seen)
                _, _, i = pure_pursuit(self.pose, path)
                if max(self.cost[int(py / RES), int(px / RES)] for px, py in path[i:]) >= 253:
                    self.cmd.publish(Twist()); path, n = astar(self.cost, self.pose, goal); replans += 1
                    if path is None: self.get_logger().error('اتقفل الطريق'); gh.abort(); return NavigateToPose.Result()
                    self.get_logger().warn(f'حاجة جديدة على المسار: خطة جديدة ({len(path) * RES:.1f} م)'); self.plan_pub.publish(path_msg(path))
            v, w, _ = pure_pursuit(self.pose, path)
            c = Twist(); c.linear.x, c.angular.z = v, w; self.cmd.publish(c)
            fb = NavigateToPose.Feedback(); fb.distance_remaining = math.dist(self.pose[:2], goal); fb.navigation_time = time.time() - t0; fb.number_of_recoveries = replans
            gh.publish_feedback(fb); time.sleep(0.1)
        self.cmd.publish(Twist()); gh.succeed(); return NavigateToPose.Result()


rclpy.init()
rclpy.spin(MiniNav2())
`,"mission.py":`import rclpy
from rclpy.node import Node
from rclpy.action import ActionClient
from nav2_msgs.action import NavigateToPose
from geometry_msgs.msg import PoseStamped

# نفس الكود بالظبط هيشتغل مع Nav2 الحقيقي: الـ action اسمه navigate_to_pose
GOALS = [(4.75, 6.9), (9.3, 2.9), (0.6, 0.6)]


class Mission(Node):
    def __init__(self):
        super().__init__('mission')
        self.client = ActionClient(self, NavigateToPose, 'navigate_to_pose'); self.i = 0; self.last = -1.0
        self.create_timer(1.0, self.start)
        # زي RViz: «📍 2D Goal Pose» بيبعت هدف على /goal_pose، وإحنا بنضيفه للمهمة
        self.create_subscription(PoseStamped, '/goal_pose', self.on_pick, 10)

    def on_pick(self, m):
        p = (m.pose.position.x, m.pose.position.y)
        if self.i >= len(GOALS): GOALS.append(p); self.get_logger().info(f'هدف جديد من RViz {p[0]:.1f}, {p[1]:.1f}'); self.send()
        else: GOALS.insert(self.i + 1, p); self.get_logger().info(f'هدف جديد من RViz: هيروح له بعد الهدف الحالي')

    def start(self):
        if not hasattr(self, 'go') and self.client.server_is_ready(): self.go = True; self.send()

    def send(self):
        if self.i >= len(GOALS): self.get_logger().info('المهمة خلصت ✓'); return
        g = NavigateToPose.Goal(); g.pose.header.frame_id = 'map'; g.pose.pose.position.x, g.pose.pose.position.y = GOALS[self.i]
        self.client.send_goal_async(g, feedback_callback=self.on_fb).add_done_callback(
            lambda f: f.result().get_result_async().add_done_callback(self.on_result))

    def on_fb(self, msg):
        f = msg.feedback
        if f.navigation_time - self.last >= 3:
            self.last = f.navigation_time; self.get_logger().info(f'هدف {self.i + 1}: باقي {f.distance_remaining:.1f} م · خطط تاني {f.number_of_recoveries} مرة')

    def on_result(self, f):
        self.get_logger().info(f'هدف {self.i + 1}: ' + {4: 'وصل ✓', 5: 'اتلغى', 6: 'فشل ✗'}.get(f.result().status, '?'))
        self.i += 1; self.last = -1.0; self.send()


rclpy.init()
rclpy.spin(Mission())
`}};_.bc={name:"Behavior cloning: شبكة بتتعلم تسوق من مدرّس",world:"corridor",files:{"behavior_cloning.py":`import math
import numpy as np
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist
from std_msgs.msg import Bool

ANGLES = [-120, -90, -75, -60, -45, -30, -15, 0, 15, 30, 60, 90]     # الأشعة اللي الشبكة بتشوفها (درجات)
DEMO_SECONDS = 90                                                  # المدرّس بيسوق دقيقة ونص


def beam(scan, deg):
    i = int(round(math.radians(deg % 360) / scan.angle_increment)) % len(scan.ranges); r = scan.ranges[i]
    return r if scan.range_min < r < scan.range_max else scan.range_max


def expert(scan):
    """المدرّس: نفس الـ wall follower (الحيطة على اليمين على بعد 40 سم)."""
    a, b = beam(scan, -90), beam(scan, -60); front = min(beam(scan, d) for d in (-20, -10, 0, 10, 20))
    alpha = math.atan2(a - b * math.cos(math.radians(30)), b * math.sin(math.radians(30))); dist = a * math.cos(alpha)
    if front < 0.45: return 0.0, 1.2
    if a > 1.2 and b > 1.4: return 0.12, -0.6
    return 0.18, max(-1.5, min(1.5, 2.0 * (0.4 - dist) + 1.5 * alpha))


def features(scan): return np.array([min(beam(scan, d), 2.0) for d in ANGLES])


class MLP:
    """شبكة صغيرة: 12 مدخل → 32 → 32 → 2 مخرج (v و ω)، بـ numpy بس."""
    def __init__(self, n_in=12, h=32, seed=0):
        r = np.random.default_rng(seed); self.W = [r.normal(0, 1 / math.sqrt(a), (a, b)) for a, b in ((n_in, h), (h, h), (h, 2))]; self.b = [np.zeros(h), np.zeros(h), np.zeros(2)]
    def forward(self, X):
        self.a = [X]
        for k in range(3):
            z = self.a[-1] @ self.W[k] + self.b[k]; self.a.append(np.tanh(z) if k < 2 else z)
        return self.a[-1]
    def train(self, X, Y, epochs=1500, lr=0.03):
        for ep in range(epochs):
            err = self.forward(X) - Y; g = 2 * err / len(X)
            for k in (2, 1, 0):                                  # backpropagation
                gW, gb = self.a[k].T @ g, g.sum(0)
                if k: g = (g @ self.W[k].T) * (1 - self.a[k] ** 2)
                self.W[k] -= lr * gW; self.b[k] -= lr * gb
        return float((err ** 2).mean())


class BehaviorCloning(Node):
    def __init__(self):
        super().__init__('behavior_cloning')
        self.declare_parameter('dagger', False)                 # ros2 param set /behavior_cloning dagger true
        self.X, self.Y = [], []; self.net = MLP(); self.mu = None; self.phase = 'demo'; self.t0 = None
        self.bumps = 0; self.diff = []; self.last_train = 0.0
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.create_subscription(Bool, '/bumper', lambda m: setattr(self, 'bumps', self.bumps + 1) if m.data else None, 10)

    def fit(self):
        X, Y = np.array(self.X), np.array(self.Y); self.mu, self.sd = X.mean(0), X.std(0) + 1e-6
        loss = self.net.train((X - self.mu) / self.sd, Y); return loss, len(X)

    def on_scan(self, scan):
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None: self.t0 = now; self.get_logger().info('المدرّس بيسوق ويسجّل…')
        f, (ve, we) = features(scan), expert(scan)
        if self.phase == 'demo':
            self.X.append(f); self.Y.append((ve, we)); v, w = ve, we
            if now - self.t0 > DEMO_SECONDS:
                loss, n = self.fit(); self.phase = 'student'; self.t1 = now; self.bumps = 0; self.last_train = now
                self.get_logger().info(f'اتعلمت من {n} مثال (الغلط {loss:.4f}). دلوقتي الشبكة هي اللي بتسوق')
        else:
            v, w = self.net.forward(((f - self.mu) / self.sd)[None])[0]; self.diff.append(abs(w - we))
            if self.get_parameter('dagger').value:                   # DAgger: المدرّس بيصحّح الأماكن اللي الطالب وصلها
                self.X.append(f); self.Y.append((ve, we))
                if now - self.last_train > 30: loss, n = self.fit(); self.last_train = now; self.get_logger().info(f'DAgger: اتدربت تاني على {n} مثال')
            if len(self.diff) % 100 == 0:
                self.get_logger().info(f'الطالب سايق {now - self.t1:5.0f} ث · الفرق عن المدرّس في ω {np.mean(self.diff[-100:]):.2f} · خبطات {self.bumps}')
        c = Twist(); c.linear.x, c.angular.z = float(np.clip(v, 0, 0.22)), float(np.clip(w, -1.5, 1.5)); self.pub.publish(c)


rclpy.init()
rclpy.spin(BehaviorCloning())
`}};_.qlearn={name:"Q-learning: الروبوت بيتعلم يتجنب لوحده",world:"empty",files:{"q_learner.py":`import math
import random
import numpy as np
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from geometry_msgs.msg import Twist, PoseStamped

ACTIONS = [(0.2, 0.0), (0.0, 1.2), (0.0, -1.2)]           # لقدام، لف شمال، لف يمين
NAMES = ['لقدام', 'شمال', 'يمين']
STARTS = [(1, 1), (3, 3), (5, 1), (1, 5), (5, 5), (3, 1.5), (2, 4)]   # أماكن فاضية في الأوضة (6 × 6)


def sector(scan, a0, a1):
    n = len(scan.ranges); r = [scan.ranges[int(round(math.radians(d % 360) / scan.angle_increment)) % n] for d in range(a0, a1 + 1, 5)]
    return min(x if math.isfinite(x) else 3.5 for x in r)


def level(d): return 0 if d < 0.35 else (1 if d < 0.8 else 2)    # قريب، متوسط، بعيد


class QLearner(Node):
    """Q-learning: الروبوت بيتعلم يتجنب الحاجات لوحده. الحالة = (شمال، قدام، يمين) كل واحد قريب/متوسط/بعيد = 27 حالة.
    المكافأة: +1 لو مشي لقدام في أمان، −0.1 لو لف، −20 لو خبط (وبعدين نرجّعه لمكان عشوائي)."""
    def __init__(self):
        super().__init__('q_learner')
        self.Q = np.zeros((27, 3)); self.eps = 1.0; self.prev = None; self.steps = 0; self.ep_steps = 0; self.episodes = []; self.k = 0
        self.alpha, self.gamma = 0.2, 0.9
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10); self.tp = self.create_publisher(PoseStamped, '/sim/set_pose', 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)

    def teleport(self):
        x, y = random.choice(STARTS); m = PoseStamped(); m.pose.position.x, m.pose.position.y = x, y
        th = random.uniform(-math.pi, math.pi); m.pose.orientation.z, m.pose.orientation.w = math.sin(th / 2), math.cos(th / 2); self.tp.publish(m)

    def on_scan(self, scan):
        L, F, R = sector(scan, 30, 90), sector(scan, -25, 25), sector(scan, -90, -30)
        s = level(L) * 9 + level(F) * 3 + level(R); crash = min(L, F, R) < 0.17
        if self.prev is not None:                               # تحديث Q للخطوة اللي فاتت
            ps, pa = self.prev
            r = -20.0 if crash else (1.0 if pa == 0 else -0.1)
            target = r if crash else r + self.gamma * self.Q[s].max()
            self.Q[ps, pa] += self.alpha * (target - self.Q[ps, pa])
        self.steps += 1; self.ep_steps += 1
        if crash:                                               # الحلقة (episode) خلصت
            self.episodes.append(self.ep_steps); self.ep_steps = 0; self.prev = None
            self.pub.publish(Twist()); self.teleport(); self.eps = max(0.05, self.eps * 0.85)   # كل ما يخبط، يجرّب عشوائي أقل
            if len(self.episodes) % 10 == 0:
                self.k += 1; self.get_logger().info(f'{len(self.episodes):3d} خبطة · متوسط آخر 10: {np.mean(self.episodes[-10:]):5.0f} خطوة قبل الخبطة · ε = {self.eps:.2f}')
            return
        a = random.randrange(3) if random.random() < self.eps else int(self.Q[s].argmax())   # ε-greedy
        self.prev = (s, a); v, w = ACTIONS[a]; c = Twist(); c.linear.x, c.angular.z = v, w; self.pub.publish(c)
        if self.steps % 1500 == 0:
            seen = [k for k in range(27) if self.Q[k].any()]
            near = [k for k in seen if k // 3 % 3 == 0]; far = [k for k in seen if k // 3 % 3 == 2]
            pct = lambda ks: 100 * np.mean([self.Q[k].argmax() == 0 for k in ks]) if ks else 0
            self.get_logger().info(f'اتعلمت ({len(seen)} حالة شافها): لما قدامي فاضي بيمشي لقدام في {pct(far):.0f}% منهم · لما قدامي حيطة قريبة بيمشي لقدام في {pct(near):.0f}% بس')


rclpy.init()
rclpy.spin(QLearner())
`}};_.lang={name:"أوامر بالكلام: من جملة لخطة مهارات",world:"empty",files:{"say_to_robot.py":`import math
import re
import rclpy
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import LaserScan
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist
from std_msgs.msg import String

# المهارات اللي الروبوت يعرفها (زي الـ tools اللي بنديها لموديل لغوي). كل مهارة ليها كلمات بتدل عليها
SKILLS = {
    'forward': ['امشي', 'قدام', 'لقدام', 'اتقدم', 'روح', 'ناحيته', 'forward', 'go', 'ahead'],
    'back':    ['ورا', 'لورا', 'ارجع', 'back', 'backward'],
    'left':    ['شمال', 'الشمال', 'left'],
    'right':   ['يمين', 'اليمين', 'right'],
    'explore': ['فاضي', 'فاضية', 'مفتوح', 'free', 'open', 'explore'],
    'home':    ['البيت', 'البداية', 'مكانك', 'home', 'start'],
    'stop':    ['اقف', 'استنى', 'stop', 'wait'],
}
DEMO = ['امشي مترين لقدام', 'امشي 5 متر كمان', 'لف شمال 90 وبعدين امشي متر', 'دوّر على مكان فاضي وروح ناحيته', 'ارجع البيت']
AR = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')


def understand(clause):
    """جملة صغيرة → (مهارة، رقم). بيدّي كل مهارة «درجة» = كام كلمة من كلماتها موجودة (زي SayCan بس من غير موديل)."""
    words = re.findall(r'[\\w.]+', clause.translate(AR).lower())
    score = {k: sum(w in v for w in words) for k, v in SKILLS.items()}
    if score['home']: score['back'] = score['forward'] = 0           # «ارجع البيت» / «روح البيت» = البيت
    best = max(score, key=score.get)
    nums = [float(w) for w in words if re.fullmatch(r'\\d+(\\.\\d+)?', w)]
    if not nums: nums = [0.5] if 'نص' in words else [2.0] if 'مترين' in words else [1.0] if 'متر' in words else []
    return (best if score[best] else None), (nums[0] if nums else None), score


class SayToRobot(Node):
    """اكتب للروبوت جملة على /cmd_text، وهو يقسمها لمهارات وينفّذهم واحدة ورا التانية.
    وقبل أي مهارة بيسأل الليزر: «أقدر؟» (affordance). لو مش هيقدر، بيقول ويعمل أحسن حاجة ممكنة."""
    def __init__(self):
        super().__init__('say_to_robot')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(LaserScan, '/scan', self.on_scan, qos_profile_sensor_data)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(String, '/cmd_text', self.on_text, 10)
        self.scan = None; self.pose = None; self.home = None; self.plan = []; self.job = None; self.demo = list(DEMO)
        self.create_timer(0.05, self.tick)

    def on_scan(self, m): self.scan = m
    def on_odom(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))
        if self.home is None: self.home = self.pose

    def ray(self, deg):                                       # أقرب حاجة في اتجاه (±6°)
        s = self.scan; n = len(s.ranges); best = 3.5
        for d in range(deg - 6, deg + 7, 2):
            r = s.ranges[int(round(math.radians(d % 360) / s.angle_increment)) % n]
            if math.isfinite(r) and s.range_min < r < best: best = r
        return best

    def on_text(self, m): self.say(m.data)

    def say(self, text):
        clauses = [c for c in re.split(r'\\s+وبعدين\\s+|\\s+و(?=\\S)|\\s+then\\s+|\\s+and\\s+|[,،]', text) if c.strip()]
        plan = []
        for c in clauses:
            skill, num, score = understand(c)
            if skill is None:
                self.get_logger().info(f'🤔 مش فاهم «{c.strip()}»: أعرف {", ".join(SKILLS)}'); continue
            plan.append((skill, num))
        self.get_logger().info(f'🗣 «{text}» → الخطة: ' + ' ← '.join(f'{k}({v:g})' if v is not None else f'{k}()' for k, v in plan))
        self.plan += plan

    def start(self, skill, num):
        x, y, th = self.pose
        if skill == 'forward':
            want = num if num is not None else 0.5; room = self.ray(0) - 0.3          # affordance: فيه مكان قدامي؟
            if want > room:
                why = f'الحيطة على بعد {room + 0.3:.2f} م' if room + 0.3 < 3.4 else 'الليزر مش شايف أبعد من 3.5 م'
                self.get_logger().info(f'⚠️ قلتلي {want:g} م، بس {why}: همشي {max(0, room):.2f} م بس')
                want = max(0.0, room)
            self.job = ('move', x, y, want, 1)
        elif skill == 'back':
            want = num if num is not None else 0.3; room = self.ray(180) - 0.3
            self.job = ('move', x, y, min(want, max(0.0, room)), -1)
        elif skill in ('left', 'right'):
            deg = num if num is not None else 90
            self.job = ('turn', th + math.radians(deg) * (1 if skill == 'left' else -1))
        elif skill == 'explore':
            best = max(range(0, 360, 15), key=self.ray)                               # الاتجاه اللي فيه أبعد مسافة
            self.get_logger().info(f'🔍 أفضى اتجاه: {best if best <= 180 else best - 360}° (فاضي {self.ray(best):.1f} م)')
            self.job = ('turn', th + math.radians(best))
        elif skill == 'home':
            hx, hy, _ = self.home; self.job = ('goto', hx, hy)
        elif skill == 'stop':
            self.job = ('wait', 20)

    def tick(self):
        if self.scan is None or self.pose is None: return
        if self.job is None:
            if not self.plan and self.demo: self.say(self.demo.pop(0)); return
            if not self.plan: self.pub.publish(Twist()); return
            self.start(*self.plan.pop(0)); return
        x, y, th = self.pose; c = Twist(); j = self.job; done = False
        if j[0] == 'move':
            d = math.hypot(x - j[1], y - j[2])
            if d >= j[3] - 0.01 or (j[4] > 0 and self.ray(0) < 0.25): done = True
            else: c.linear.x = 0.2 * j[4]
        elif j[0] == 'turn':
            e = (j[1] - th + math.pi) % (2 * math.pi) - math.pi
            if abs(e) < 0.03: done = True
            else: c.angular.z = max(-1.5, min(1.5, 3 * e))
        elif j[0] == 'goto':
            d = math.hypot(j[1] - x, j[2] - y)
            if d < 0.08: done = True
            else:
                e = (math.atan2(j[2] - y, j[1] - x) - th + math.pi) % (2 * math.pi) - math.pi
                c.linear.x = min(0.2, d) if abs(e) < 0.3 else 0.0; c.angular.z = max(-1.5, min(1.5, 3 * e))
        elif j[0] == 'wait':
            self.job = ('wait', j[1] - 1); done = j[1] <= 0
        if done:
            self.pub.publish(Twist()); self.job = None
            self.get_logger().info(f'✅ خلصت · أنا في ({x:.2f}, {y:.2f}) باصص {math.degrees(th):.0f}°')
            if not self.plan and not self.demo: self.get_logger().info('اكتب: ros2 topic pub /cmd_text std_msgs/msg/String "data: لف يمين 45 وامشي نص متر" --once')
            return
        self.pub.publish(c)


rclpy.init()
rclpy.spin(SayToRobot())
`}};_.kin={name:"موديل العجلتين (kinematics)",world:"empty",files:{"kin.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

R, B = 0.033, 0.160                 # نص قطر العجلة، والمسافة بين العجلتين (روبوت burger)


class Kinematics(Node):
    """روبوت بعجلتين بيتحكم في حاجتين بس: v (لقدام) و ω (يلف). كل عجلة سرعتها v ∓ ω·B/2.
    هنعمل 3 تجارب ونقيس على المكان الحقيقي (/ground_truth/odom): دايرة، ولف في المكان، ومحاولة نمشي على جنب."""
    def __init__(self):
        super().__init__('kinematics')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.tests = [('circle', 0.15, 0.0, 0.5, 2 * math.pi / 0.5), ('spin', 0.0, 0.0, 1.0, 2 * math.pi / 1.0), ('sideways', 0.0, 0.2, 0.0, 2.0)]
        self.pose = None; self.t0 = None; self.track = []
        self.create_timer(0.05, self.tick)

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def tick(self):
        if self.pose is None: return
        if not self.tests: self.pub.publish(Twist()); return
        name, v, vy, w, T = self.tests[0]
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None:
            self.t0 = now; self.track = [self.pose]
            vl, vr = v - w * B / 2, v + w * B / 2
            self.get_logger().info(f'{name}: v={v} m/s sideways={vy} m/s ω={w} rad/s → left wheel {vl:.3f} m/s ({vl / R:.2f} rad/s), right {vr:.3f} m/s ({vr / R:.2f} rad/s)')
        if now - self.t0 < T:
            c = Twist(); c.linear.x = v; c.linear.y = vy; c.angular.z = w
            self.pub.publish(c); self.track.append(self.pose); return
        self.pub.publish(Twist())
        xs = [p[0] for p in self.track]; ys = [p[1] for p in self.track]
        (x0, y0, _), (x1, y1, _) = self.track[0], self.track[-1]
        if name == 'circle':
            d = ((max(xs) - min(xs)) + (max(ys) - min(ys))) / 2
            self.get_logger().info(f'   radius: v/ω says {v / w:.3f} m, the real circle {d / 2:.3f} m')
        else:
            self.get_logger().info(f'   it moved {math.hypot(x1 - x0, y1 - y0) * 100:.1f} cm')
        self.tests.pop(0); self.t0 = None


rclpy.init()
rclpy.spin(Kinematics())
`}};_.odom={name:"الـ odometry: أويلر ولا قوس؟",world:"empty",files:{"odom.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from sensor_msgs.msg import JointState
from geometry_msgs.msg import Twist

R, B = 0.033, 0.160
RATES = (0.5, 0.05)                 # بنحدّث كل نص ثانية، وكل 50 ms: الفرق بين الطرق بيبان لما التحديث بطيء


def step(pose, dl, dr, how):
    """العجلة الشمال مشيت dl متر واليمين dr: الروبوت راح فين؟"""
    x, y, th = pose
    ds, dth = (dl + dr) / 2, (dr - dl) / B
    if how == 'euler':                                   # امشي في الاتجاه القديم، وبعدين لف
        return x + ds * math.cos(th), y + ds * math.sin(th), th + dth
    if how == 'mid':                                     # امشي في نص الزاوية (Runge-Kutta 2)
        return x + ds * math.cos(th + dth / 2), y + ds * math.sin(th + dth / 2), th + dth
    if abs(dth) < 1e-9: return x + ds * math.cos(th), y + ds * math.sin(th), th
    r = ds / dth                                         # قوس دايرة بالظبط
    return x + r * (math.sin(th + dth) - math.sin(th)), y - r * (math.cos(th + dth) - math.cos(th)), th + dth


class ThreeOdometries(Node):
    def __init__(self):
        super().__init__('three_odometries')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(JointState, '/joint_states', self.on_js, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.last = {}; self.lastUpd = {}; self.truth = None; self.p = {}; self.t0 = None
        self.create_timer(0.05, self.drive)

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.truth = (p.x, p.y, 2 * math.atan2(q.z, q.w))
        if not self.p: self.p = {(dt, k): self.truth for dt in RATES for k in ('euler', 'mid', 'arc')}

    def on_js(self, m):
        now = self.get_clock().now().nanoseconds / 1e9
        if not self.p: return
        for dt in RATES:
            if dt not in self.last: self.last[dt] = list(m.position); self.lastUpd[dt] = now; continue
            if now - self.lastUpd[dt] < dt: continue
            dl, dr = (m.position[0] - self.last[dt][0]) * R, (m.position[1] - self.last[dt][1]) * R
            self.last[dt] = list(m.position); self.lastUpd[dt] = now
            for k in ('euler', 'mid', 'arc'): self.p[(dt, k)] = step(self.p[(dt, k)], dl, dr, k)

    def drive(self):
        if self.truth is None: return
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None: self.t0 = now
        t = now - self.t0
        if t < 12:                                       # تعرّج: لف يمين وشمال
            c = Twist(); c.linear.x = 0.2; c.angular.z = 1.6 * math.sin(0.8 * t); self.pub.publish(c); return
        self.pub.publish(Twist())
        if self.t0 > 0:
            tx, ty, _ = self.truth
            self.get_logger().info(f'truth: ({tx:.3f}, {ty:.3f})')
            for (dt, k), (x, y, th) in self.p.items():
                self.get_logger().info(f'every {dt:4.2f} s  {k:5s}: ({x:.3f}, {y:.3f})  error {math.hypot(x - tx, y - ty) * 100:5.1f} cm')
            self.t0 = -1e9


rclpy.init()
rclpy.spin(ThreeOdometries())
`}};_.gyro={name:"الـ gyro يصلّح الاتجاه",world:"empty",files:{"gyro.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from sensor_msgs.msg import JointState, Imu
from geometry_msgs.msg import Twist

R, B = 0.033, 0.160
wrap = lambda a: (a + math.pi) % (2 * math.pi) - math.pi


class GyroHelps(Node):
    """3 لفات حوالين مربع 1 متر. مرة الاتجاه من العجل بس، ومرة من الـ gyro (والمسافة من العجل).
    العجل بيزحلق شوية في كل لفة، فالاتجاه بيغلط، وغلط الاتجاه بيكبر غلط المكان مع كل متر."""
    def __init__(self):
        super().__init__('gyro_helps')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(JointState, '/joint_states', self.on_js, 10)
        self.create_subscription(Imu, '/imu', self.on_imu, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.wheel = None; self.gyro = None; self.last = None
        self.bias = 0.0; self.calib = []; self.yaw = 0.0; self.imuT = None; self.lastYaw = 0.0                     # أول ثانيتين الروبوت واقف: بنقيس الـ bias بتاع الـ gyro
        self.truth = None; self.leg = 0; self.mode = 'go'; self.start = None
        self.create_timer(0.02, self.tick)

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.truth = (p.x, p.y, 2 * math.atan2(q.z, q.w))
        if self.wheel is None: self.wheel = list(self.truth); self.gyro = list(self.truth)

    def on_imu(self, m):
        if self.calib is not None: self.calib.append(m.angular_velocity.z)
        now = m.header.stamp.sec + m.header.stamp.nanosec * 1e-9
        if self.calib is None and self.imuT is not None: self.yaw += (m.angular_velocity.z - self.bias) * (now - self.imuT)   # 100 مرة في الثانية
        self.imuT = now

    def on_js(self, m):
        if self.wheel is None: return
        now = self.get_clock().now().nanoseconds / 1e9
        if self.last is None: self.last = list(m.position); self.lastT = now; return
        dl, dr = (m.position[0] - self.last[0]) * R, (m.position[1] - self.last[1]) * R
        dyaw = self.yaw - self.lastYaw; self.lastYaw = self.yaw
        self.last = list(m.position); self.lastT = now
        ds = (dl + dr) / 2
        for p, dth in ((self.wheel, (dr - dl) / B), (self.gyro, dyaw)):
            p[0] += ds * math.cos(p[2] + dth / 2); p[1] += ds * math.sin(p[2] + dth / 2); p[2] += dth

    def tick(self):
        if self.wheel is None: return
        c = Twist()
        if self.leg >= 12:                                  # 3 لفات × 4 أضلاع
            self.pub.publish(c)
            if self.mode != 'done':
                self.mode = 'done'; tx, ty, tth = self.truth
                for name, (x, y, th) in (('wheels only', self.wheel), ('wheels + gyro', self.gyro)):
                    self.get_logger().info(f'{name:13s}: heading error {math.degrees(wrap(th - tth)):6.1f}°   position error {math.hypot(x - tx, y - ty) * 100:5.1f} cm')
            return
        if self.calib is not None:                           # الـ gyro بيقول قيمة صغيرة حتى وهو واقف (bias)
            if len(self.calib) < 200: self.pub.publish(c); return
            self.bias = sum(self.calib) / len(self.calib); self.calib = None
            self.get_logger().info(f'gyro bias while standing still: {math.degrees(self.bias):.2f}°/s (that is {math.degrees(self.bias) * 60:.1f}° a minute, if you never correct it)')
        p = self.gyro                                        # بنسوق بالـ gyro، ونقارن الاتنين بالحقيقة
        if self.start is None: self.start = list(p)
        if self.mode == 'go':
            if math.hypot(p[0] - self.start[0], p[1] - self.start[1]) >= 1.0: self.mode = 'turn'; self.start = list(p)
            else: c.linear.x = 0.18
        else:
            e = wrap(self.start[2] + math.pi / 2 - p[2])
            if abs(e) < 0.01: self.mode = 'go'; self.leg += 1; self.start = None
            else: c.angular.z = max(-1.5, min(1.5, 4 * e))
        self.pub.publish(c)


rclpy.init()
rclpy.spin(GyroHelps())
`}};_.pose={name:"روح لمكان واتجاه (polar controller)",world:"empty",files:{"pose.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

wrap = lambda a: (a + math.pi) % (2 * math.pi) - math.pi
K_RHO, K_ALPHA, K_BETA = 0.5, 1.5, -0.6       # لازم K_RHO > 0، و K_BETA < 0، و K_ALPHA > K_RHO (Siegwart)


class GoToPose(Node):
    """روح لنقطة وتقف بزاوية معينة، في حركة واحدة ناعمة (من غير «لف، امشي، لف»).
    ρ = المسافة للهدف، α = الهدف فين بالنسبة لقدام الروبوت، β = الزاوية اللي لسه محتاج يلفها في الآخر."""
    def __init__(self):
        super().__init__('go_to_pose')
        self.goals = [(3.0, 1.0, math.pi / 2), (4.5, 4.0, math.pi), (1.5, 4.5, -math.pi / 2), (1.0, 1.0, 0.0)]
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.t0 = None

    def on_odom(self, m):
        if not self.goals: self.pub.publish(Twist()); return
        p, q = m.pose.pose.position, m.pose.pose.orientation
        x, y, th = p.x, p.y, 2 * math.atan2(q.z, q.w)
        gx, gy, gth = self.goals[0]
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None: self.t0 = now
        rho = math.hypot(gx - x, gy - y)
        alpha = wrap(math.atan2(gy - y, gx - x) - th)
        beta = wrap(gth - th - alpha)
        if rho < 0.03 and abs(wrap(gth - th)) < 0.05:
            self.get_logger().info(f'reached ({gx}, {gy}, {math.degrees(gth):.0f}°) in {now - self.t0:.1f} s · off by {rho * 100:.1f} cm and {math.degrees(wrap(gth - th)):.1f}°')
            self.goals.pop(0); self.t0 = None; self.pub.publish(Twist()); return
        v = K_RHO * rho
        w = K_ALPHA * alpha + K_BETA * beta
        if abs(alpha) > math.pi / 2: v = -v                 # الهدف ورا: ارجع لورا بدل ما تلف كتير
        c = Twist(); c.linear.x = max(-0.22, min(0.22, v)); c.angular.z = max(-2.0, min(2.0, w))
        self.pub.publish(c)


rclpy.init()
rclpy.spin(GoToPose())
`}};_.pursuit={name:"Pure Pursuit: قد إيه تبص لقدام؟",world:"empty",files:{"pursuit.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist, PoseStamped

wrap = lambda a: (a + math.pi) % (2 * math.pi) - math.pi
PATH = [(0.6 + i * 0.02, 3.0 + 1.0 * math.sin((i * 0.02) * 1.4)) for i in range(240)]   # موجة sin طولها 4.8 متر
V = 0.18


class PurePursuit(Node):
    """Pure Pursuit: بص على نقطة على المسار قدامك بمسافة L (lookahead)، ولف على قوس يوصلك ليها: κ = 2·sin(α) / L.
    هنجرّب 3 قيم لـ L، ونقيس بُعد الروبوت الحقيقي عن المسار (cross-track error)."""
    def __init__(self):
        super().__init__('pure_pursuit')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.reset = self.create_publisher(PoseStamped, '/sim/set_pose', 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.tries = [0.15, 0.4, 0.8]; self.err = []; self.t0 = None; self.i = 0; self.ready = 0
        self.create_timer(0.05, self.tick)
        self.pose = None

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def start(self):
        s = PoseStamped(); s.pose.position.x, s.pose.position.y = PATH[0]
        th = math.atan2(PATH[1][1] - PATH[0][1], PATH[1][0] - PATH[0][0]) + 0.3      # بادئ مايل شوية عن المسار
        s.pose.orientation.z, s.pose.orientation.w = math.sin(th / 2), math.cos(th / 2)
        self.reset.publish(s); self.i = 0; self.err = []; self.ready = 10

    def tick(self):
        if self.pose is None: return
        if not self.tries: self.pub.publish(Twist()); return
        if self.t0 is None: self.start(); self.t0 = self.get_clock().now().nanoseconds / 1e9; return
        if self.ready: self.ready -= 1; self.pub.publish(Twist()); return
        L = self.tries[0]; x, y, th = self.pose
        # أقرب نقطة على المسار (بندوّر قدام آخر نقطة بس)، و ده الـ cross-track error
        near = min(range(self.i, min(self.i + 40, len(PATH))), key=lambda k: math.hypot(PATH[k][0] - x, PATH[k][1] - y))
        self.i = near; self.err.append(math.hypot(PATH[near][0] - x, PATH[near][1] - y))
        j = near
        while j < len(PATH) - 1 and math.hypot(PATH[j][0] - x, PATH[j][1] - y) < L: j += 1
        if near >= len(PATH) - 3:
            t = self.get_clock().now().nanoseconds / 1e9 - self.t0
            self.get_logger().info(f'lookahead {L:.2f} m: average error {sum(self.err) / len(self.err) * 100:4.1f} cm, worst {max(self.err) * 100:4.1f} cm, {t:.1f} s')
            self.tries.pop(0); self.t0 = None; self.pub.publish(Twist()); return
        alpha = wrap(math.atan2(PATH[j][1] - y, PATH[j][0] - x) - th)
        c = Twist(); c.linear.x = V; c.angular.z = max(-2.5, min(2.5, V * 2 * math.sin(alpha) / L))
        self.pub.publish(c)


rclpy.init()
rclpy.spin(PurePursuit())
`}};_.limits={name:"حدود سرعة العجل",world:"empty",files:{"limits.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

B = 0.160
WHEEL_MAX = 0.22                     # أقصى سرعة لكل عجلة (m/s)


def clip_each(v, w):                 # الغلط الشائع: كل عجلة تتقص لوحدها
    vl, vr = v - w * B / 2, v + w * B / 2
    vl, vr = max(-WHEEL_MAX, min(WHEEL_MAX, vl)), max(-WHEEL_MAX, min(WHEEL_MAX, vr))
    return (vl + vr) / 2, (vr - vl) / B


def scale_both(v, w):                # الصح: صغّر الاتنين بنفس النسبة، فالانحناء (ω/v) يفضل زي ما هو
    vl, vr = v - w * B / 2, v + w * B / 2
    k = max(1.0, abs(vl) / WHEEL_MAX, abs(vr) / WHEEL_MAX)
    return v / k, w / k


class Limits(Node):
    """الأمر: v = 0.2 و ω = 1.5، يعني دايرة نص قطرها v/ω = 13 سم. بس العجلة اليمين محتاجة 0.32 m/s وأقصاها 0.22.
    نقص الأمر بطريقتين، ونقيس الدايرة الحقيقية اللي الروبوت عملها."""
    def __init__(self):
        super().__init__('limits')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.tries = [('clip each wheel', clip_each), ('scale both', scale_both)]; self.pose = None; self.t0 = None; self.track = []
        self.create_timer(0.05, self.tick)

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y)

    def tick(self):
        if self.pose is None: return
        if not self.tries: self.pub.publish(Twist()); return
        name, f = self.tries[0]
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None: self.t0 = now; self.track = []
        v, w = f(0.2, 1.5)
        if now - self.t0 < 2 * math.pi / w + 0.5:
            c = Twist(); c.linear.x = v; c.angular.z = w; self.pub.publish(c); self.track.append(self.pose); return
        xs = [p[0] for p in self.track[10:]]; ys = [p[1] for p in self.track[10:]]
        r = ((max(xs) - min(xs)) + (max(ys) - min(ys))) / 4
        self.get_logger().info(f'{name:15s}: v={v:.3f} ω={w:.3f} → circle radius {r * 100:.1f} cm (wanted {0.2 / 1.5 * 100:.1f} cm)')
        self.tries.pop(0); self.t0 = None; self.pub.publish(Twist())


rclpy.init()
rclpy.spin(Limits())
`}};_.calib={name:"معايرة المشي المستقيم",world:"empty",files:{"calib.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist, PoseStamped

T = 8.0                              # كل تجربة: 8 ثواني على خط مستقيم بسرعة 0.2


class Calib(Node):
    """معايرة: العجلتين مش متطابقتين، فالأمر "امشي مستقيم" بيطلع قوس. نمشي، نقيس الانحراف من الحقيقة (ground truth)،
    نحسب trim (ω صغيرة بتعوّض)، ونعيد. 3 جولات: من غير تعويض، بعد أول تعويض، بعد التاني."""
    def __init__(self):
        super().__init__('calib')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.reset = self.create_publisher(PoseStamped, '/sim/set_pose', 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.trim = 0.0; self.run = 0; self.t0 = None; self.pose = None; self.wait = 0
        self.create_timer(0.05, self.tick)

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def tick(self):
        if self.pose is None or self.run >= 3: self.pub.publish(Twist()); return
        now = self.get_clock().now().nanoseconds / 1e9
        if self.t0 is None:
            s = PoseStamped(); s.pose.position.x, s.pose.position.y = 0.5, 2.0; s.pose.orientation.w = 1.0
            self.reset.publish(s); self.t0 = now; self.wait = 10; return
        if self.wait: self.wait -= 1; self.t0 = now; self.pub.publish(Twist()); return
        if now - self.t0 < T:
            c = Twist(); c.linear.x = 0.2; c.angular.z = self.trim; self.pub.publish(c); return
        x, y, th = self.pose
        self.get_logger().info(f'run {self.run + 1}: trim {self.trim:+.4f} rad/s → went {x - 0.5:.2f} m, sideways {y - 2.0:+.3f} m, heading {math.degrees(th):+.1f}°')
        self.trim -= th / T          # الانحراف في الاتجاه ÷ الزمن = قد إيه الروبوت بيلف لوحده
        self.run += 1; self.t0 = None; self.pub.publish(Twist())


rclpy.init()
rclpy.spin(Calib())
`}};_.turn={name:"لف 90°: P ولا PD؟",world:"empty",files:{"turn.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from sensor_msgs.msg import Imu
from geometry_msgs.msg import Twist

wrap = lambda a: (a + math.pi) % (2 * math.pi) - math.pi
TRIES = [('P  Kp=2', 2.0, 0.0), ('P  Kp=6', 6.0, 0.0), ('PD Kp=6 Kd=0.5', 6.0, 0.5)]


class Turn(Node):
    """لف 90° في مكانك، 4 مرات، بتلات متحكمات. الـ P بياخد الغلط في الاتجاه، والـ D بياخد سرعة اللف من الـ gyro.
    بنقيس من الحقيقة (/ground_truth/odom): أقصى تعدية (overshoot)، والوقت لحد ما يستقر جوه ±2°."""
    def __init__(self):
        super().__init__('turn_pd')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.create_subscription(Imu, '/imu', self.on_imu, 10)
        self.th = None; self.truth = None; self.rate = 0.0
        self.k = 0; self.turn = 0; self.goal = None; self.t0 = None; self.over = []; self.settle = []; self.peak = 0; self.inside = None
        self.create_timer(0.02, self.tick)                # 50 مرة في الثانية

    def on_odom(self, m): q = m.pose.pose.orientation; self.th = 2 * math.atan2(q.z, q.w)
    def on_truth(self, m): q = m.pose.pose.orientation; self.truth = 2 * math.atan2(q.z, q.w)
    def on_imu(self, m): self.rate = m.angular_velocity.z

    def tick(self):
        if self.th is None or self.truth is None: return
        if self.k >= len(TRIES): self.pub.publish(Twist()); return
        name, kp, kd = TRIES[self.k]
        now = self.get_clock().now().nanoseconds / 1e9
        if self.goal is None: self.goal = wrap(self.th + math.pi / 2); self.goalT = wrap(self.truth + math.pi / 2); self.t0 = now; self.peak = 0; self.inside = None
        e = wrap(self.goal - self.th)
        c = Twist(); c.angular.z = kp * e - kd * self.rate     # D على القراية: سرعة اللف من الـ gyro
        self.pub.publish(c)
        eT = math.degrees(wrap(self.truth - self.goalT))      # موجبة = عدّى الهدف
        self.peak = max(self.peak, eT)
        if abs(eT) < 2: self.inside = self.inside or now
        else: self.inside = None
        if now - self.t0 > 3.0:
            self.over.append(self.peak); self.settle.append((self.inside or now) - self.t0)
            self.turn += 1; self.goal = None
            if self.turn == 4:
                self.get_logger().info(f'{name:15s}: overshoot {sum(self.over) / 4:4.1f}°, settles in {sum(self.settle) / 4:.2f} s')
                self.k += 1; self.turn = 0; self.over = []; self.settle = []


rclpy.init()
rclpy.spin(Turn())
`}};_.relay={name:"ضبط أوتوماتيك بالـ relay (Ziegler–Nichols)",world:"empty",files:{"relay.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from sensor_msgs.msg import Imu
from geometry_msgs.msg import Twist

wrap = lambda a: (a + math.pi) % (2 * math.pi) - math.pi
D = 1.5                                            # قوة الـ relay: ω = +D أو −D


class Relay(Node):
    """ضبط أوتوماتيك (Åström–Hägglund 1984): بدل ما تزوّد Kp لحد ما يتذبذب، حط «relay»: لو الاتجاه أقل من الهدف لف بـ +D،
    لو أكتر لف بـ −D. الروبوت بيتذبذب لوحده، ومن ارتفاع الذبذبة (a) وزمنها (Tu) بنحسب Ku = 4D/(πa).
    بعدين قواعد Ziegler–Nichols بتدّينا Kp و Kd، ونجرّبهم على لفة 90°."""
    def __init__(self):
        super().__init__('relay_tune')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.create_subscription(Odometry, '/odom', self.on_odom, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.create_subscription(Imu, '/imu', self.on_imu, 10)
        self.th = None; self.truth = None; self.rate = 0.0; self.ref = None; self.sign = 1
        self.flips = []; self.hi = -9; self.lo = 9; self.peaks = []; self.mode = 'relay'; self.t0 = None
        self.create_timer(0.02, self.tick)

    def on_odom(self, m): q = m.pose.pose.orientation; self.th = 2 * math.atan2(q.z, q.w)
    def on_truth(self, m): q = m.pose.pose.orientation; self.truth = 2 * math.atan2(q.z, q.w)
    def on_imu(self, m): self.rate = m.angular_velocity.z

    def tick(self):
        if self.th is None or self.truth is None: return
        now = self.get_clock().now().nanoseconds / 1e9
        if self.ref is None: self.ref = self.th
        if self.mode == 'relay':
            e = wrap(self.ref - self.th)
            s = 1 if e > 0 else -1
            if s != self.sign:                       # الـ relay قلب: نسجّل الوقت وأعلى وأوطى نقطة في النص اللي فات
                self.flips.append(now); self.sign = s
                if len(self.flips) > 2: self.peaks.append(self.hi - self.lo); self.hi, self.lo = -9, 9
            self.hi = max(self.hi, -e); self.lo = min(self.lo, -e)
            c = Twist(); c.angular.z = D * s; self.pub.publish(c)
            if len(self.flips) >= 12:                # 6 دورات، ونسيب أول دورتين
                a = sum(self.peaks[2:]) / len(self.peaks[2:]) / 2                 # نص المسافة من القمة للقاع
                Tu = (self.flips[-1] - self.flips[3]) / ((len(self.flips) - 4) / 2)
                self.Ku = 4 * D / (math.pi * a); self.Tu = Tu
                self.get_logger().info(f'relay: swings ±{math.degrees(a):.1f}° every {Tu:.2f} s → Ku = {self.Ku:.1f}, Tu = {Tu:.2f} s')
                self.sets = [('Ziegler–Nichols PD', 0.8 * self.Ku, 0.1 * self.Ku * Tu),       # Kp = 0.8 Ku، Kd = Kp·Tu/8
                             ('ZN «no overshoot»', 0.2 * self.Ku, 0.066 * self.Ku * Tu)]
                self.mode = 'test'; self.turns = 0; self.goal = None; self.pub.publish(Twist())
            return
        if self.mode == 'test':
            name, self.kp, self.kd = self.sets[0]
            if self.goal is None:
                self.goal = wrap(self.th + math.pi / 2); self.goalT = wrap(self.truth + math.pi / 2); self.t0 = now; self.peak = 0; self.inside = None
            c = Twist(); c.angular.z = self.kp * wrap(self.goal - self.th) - self.kd * self.rate; self.pub.publish(c)
            eT = math.degrees(wrap(self.truth - self.goalT)); self.peak = max(self.peak, eT)
            self.inside = (self.inside or now) if abs(eT) < 2 else None
            if now - self.t0 > 3:
                self.res = getattr(self, 'res', []) + [(self.peak, (self.inside or now) - self.t0)]
                self.turns += 1; self.goal = None
                if self.turns == 3:
                    o = sum(r[0] for r in self.res) / 3; t = sum(r[1] for r in self.res) / 3
                    self.get_logger().info(f'{name:19s} Kp = {self.kp:5.2f}, Kd = {self.kd:.3f}: overshoot {o:4.1f}°, settles in {t:.2f} s')
                    self.sets.pop(0); self.turns = 0; self.res = []
                    if not self.sets: self.mode = 'done'; self.pub.publish(Twist())


rclpy.init()
rclpy.spin(Relay())
`}};_.linepd={name:"متتبّع خط بـ PD: إيه اللي بيحدد السرعة؟",world:"line",files:{"linepd.py":`import math
import rclpy
from rclpy.node import Node
from nav_msgs.msg import Odometry
from std_msgs.msg import UInt8MultiArray
from geometry_msgs.msg import Twist, PoseStamped

TRACK = [(1, 1), (5, 1), (5.6, 1.6), (5.6, 2.4), (5, 3), (1, 3), (0.4, 2.4), (0.4, 1.6), (1, 1)]
TRIES = [('P  at 0.15', 0.15, 3.0, 0.0, False), ('P  at 0.22', 0.22, 3.0, 0.0, False), ('PD at 0.22', 0.22, 6.0, 0.4, False), ('PD + slow down', 0.22, 6.0, 0.4, True)]


def off_track(x, y):                       # أقرب مسافة من الروبوت للخط (من الحقيقة)
    best = 9
    for (ax, ay), (bx, by) in zip(TRACK, TRACK[1:]):
        dx, dy = bx - ax, by - ay; t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        best = min(best, math.hypot(ax + t * dx - x, ay + t * dy - y))
    return best


class LinePD(Node):
    """3 حساسات بس (0 أو 1)، بس نعمل منهم رقم: الغلط e من −1 (الخط يمين) لـ +1 (الخط شمال)، و ±2 لو ضاع.
    P: ω = Kp·e. PD: نزوّد Kd·(تغيّر e في الثانية). بنمشي 6.5 متر (نص التراك، فيه 4 كورنرات)، ونجرّب: P بطيء، و P سريع، و PD سريع، و PD سريع بيهدّي في الكورنر."""
    def __init__(self):
        super().__init__('line_pd')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.reset = self.create_publisher(PoseStamped, '/sim/set_pose', 10)
        self.create_subscription(UInt8MultiArray, '/line_sensors', self.on_line, 10)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.e = 0.0; self.lastE = 0.0; self.lastT = None; self.pos = None; self.run = None; self.wait = 0
        self.create_timer(0.02, self.tick)

    def on_truth(self, m): self.pos = (m.pose.pose.position.x, m.pose.pose.position.y)

    def on_line(self, m):
        left, mid, right = m.data
        if left and mid: self.e = 0.5
        elif right and mid: self.e = -0.5
        elif left: self.e = 1.0
        elif right: self.e = -1.0
        elif mid: self.e = 0.0
        else: self.e = 2.0 if self.e > 0 else -2.0       # ضاع: افتكر كان فين
        self.lost = getattr(self, 'lost', 0) + (not (left or mid or right))

    def tick(self):
        if self.pos is None: return
        now = self.get_clock().now().nanoseconds / 1e9
        if self.run is None:
            if not TRIES: self.pub.publish(Twist()); return
            s = PoseStamped(); s.pose.position.x, s.pose.position.y = 1.6, 1.0; s.pose.orientation.w = 1.0
            self.reset.publish(s); self.wait = 15; self.run = TRIES.pop(0); self.dist = 0; self.last = None; self.errs = []; self.lost = 0; self.t0 = now; return
        if self.wait: self.wait -= 1; self.t0 = now; self.last = self.pos; self.lastE = self.e; self.lastT = now; self.pub.publish(Twist()); return
        name, v, kp, kd, slow = self.run
        raw = (self.e - self.lastE) / max(1e-3, now - self.lastT); self.lastE = self.e; self.lastT = now
        self.de = 0.7 * getattr(self, 'de', 0.0) + 0.3 * raw          # D من غير فلتر بيبقى نبضات: low-pass
        de = self.de
        if slow: v = v * (1 - 0.35 * abs(self.e))                     # الغلط كبير = كورنر: هدّي
        c = Twist(); c.linear.x = v; c.angular.z = max(-2.84, min(2.84, kp * self.e + kd * de)); self.pub.publish(c)
        self.dist += math.hypot(self.pos[0] - self.last[0], self.pos[1] - self.last[1]); self.last = self.pos
        self.errs.append(off_track(*self.pos))
        if self.dist > 6.5 or now - self.t0 > 60:
            self.get_logger().info(f'{name:15s}: {now - self.t0:4.1f} s, off the line {sum(self.errs) / len(self.errs) * 100:3.1f} cm on average, worst {max(self.errs) * 100:4.1f} cm, line lost {self.lost} times')
            self.run = None; self.pub.publish(Twist())


rclpy.init()
rclpy.spin(LinePD())
`}};_.ball={name:"الكاميرا: دوّر على الكورة بلونها",world:"arena",files:{"ball.py":`import math, time
import numpy as np
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist

BALL = (3.2, 2.4)                          # مكان الكورة الحقيقي في «ملعب كورة» (عشان نقيس الغلط بس)
FOV = 1.08                                 # زاوية الكاميرا: 62°


def find_ball(img):
    """الكورة البرتقاني: أحمر عالي، وأخضر في النص، وأزرق واطي. بيرجّع (مكانها في الصورة من 0 لـ 1، وعرضها بالبكسل) أو None"""
    r, g, b = img[..., 0].astype(int), img[..., 1].astype(int), img[..., 2].astype(int)
    mask = (r > 180) & (g > 80) & (g < 190) & (b < 90)
    if mask.sum() < 2: return None, mask
    cols = np.nonzero(mask.any(axis=0))[0]
    return (cols.mean() + 0.5) / img.shape[1], cols.max() - cols.min() + 1, mask


class Ball(Node):
    """بنلف في المكان لحد ما نشوف الكورة، وكل صورة بنعالجها بـ 3 دقات: 160 و 80 و 40 بكسل عرض.
    لكل دقة: الوقت، وغلط الاتجاه للكورة (من الحقيقة). والـ mask بيتنشر على /ball/mask: شوفه في تاب 📷 الكاميرا."""
    def __init__(self):
        super().__init__('ball_finder')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.dbg = self.create_publisher(Image, '/ball/mask', 2)
        self.create_subscription(Image, '/camera/image_raw', self.on_image, 2)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.pose = None; self.stats = {1: [], 2: [], 4: []}; self.tries = {1: 0, 2: 0, 4: 0}; self.seen = 0

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x + 0.09 * math.cos(2 * math.atan2(q.z, q.w)), p.y + 0.09 * math.sin(2 * math.atan2(q.z, q.w)), 2 * math.atan2(q.z, q.w))

    def on_image(self, m):
        if self.pose is None: return
        img = np.frombuffer(bytes(m.data), np.uint8).reshape(m.height, m.width, 3)
        twist = Twist(); twist.angular.z = 0.6                       # لف لحد ما تلاقيها
        for k in (1, 2, 4):                                          # نفس الصورة بـ 3 دقات (كل k بكسل ناخد واحد)
            small = img[::k, ::k]
            t = time.process_time()                                  # وقت المعالج الحقيقي (ساعة المحاكاة مابتتحركش وإحنا بنحسب)
            for _ in range(20): res = find_ball(small)
            ms = (time.process_time() - t) * 1000 / 20
            self.tries[k] += 1
            if res[0] is None: continue
            u, width, mask = res
            bearing = math.atan((0.5 - u) * 2 * math.tan(FOV / 2))   # من مكانها في الصورة لزاوية
            x, y, th = self.pose
            truth = math.atan2(BALL[1] - y, BALL[0] - x) - th
            truth = (truth + math.pi) % (2 * math.pi) - math.pi
            self.stats[k].append((ms, abs(math.degrees(bearing - truth)), small.shape[1]))
            if k == 1:
                twist.angular.z = 0.0                                # لقيناها: اقف وبصّ عليها
                out = Image(height=mask.shape[0], width=mask.shape[1], encoding='mono8', step=mask.shape[1], data=(mask * 255).astype(np.uint8).tobytes())
                self.dbg.publish(out); self.seen += 1
        self.pub.publish(twist)
        if self.seen == 20:
            for k, v in self.stats.items():
                v = v[-20:]
                self.get_logger().info(f'{v[0][2]:>3} px wide: {np.mean([a for a, _, _ in v]):.3f} ms a picture, bearing error {np.mean([e for _, e, _ in v]):.2f}°, saw it in {len(self.stats[k])} of {self.tries[k]} pictures')
            self.seen += 1


rclpy.init()
rclpy.spin(Ball())
`}};_.chase={name:"اجري ورا الكورة: عدد الصور ولا عمرها؟",world:"arena",files:{"chase.py":`import math
from collections import deque
import numpy as np
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Twist, PoseStamped

FOV = 1.08
TRIES = [('10 pictures/s, fresh', 1, 0.0), ('10 pictures/s, 0.4 s old', 1, 0.4), ('2.5 pictures/s, fresh', 4, 0.0)]


def bearing_of_ball(img):
    r, g, b = img[..., 0].astype(int), img[..., 1].astype(int), img[..., 2].astype(int)
    cols = np.nonzero(((r > 180) & (g > 80) & (g < 190) & (b < 90)).any(axis=0))[0]
    if len(cols) == 0: return None
    u = (cols.mean() + 0.5) / img.shape[1]
    return math.atan((0.5 - u) * 2 * math.tan(FOV / 2))


class Chase(Node):
    """الروبوت بيجري ورا الكورة بالكاميرا بس. 3 تجارب: 10 صور في الثانية طازة، و 10 صور بس كل صورة عمرها 0.4 ثانية
    (المعالجة بطيئة، فالقرار بيتاخد على صورة قديمة)، و 2.5 صورة في الثانية بس طازة. أيهم يوصل أسرع ومن غير لف ودوران؟"""
    def __init__(self):
        super().__init__('chaser')
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.reset = self.create_publisher(PoseStamped, '/sim/set_pose', 10)
        self.create_subscription(Image, '/camera/image_raw', self.on_image, 2)
        self.create_subscription(Odometry, '/ground_truth/odom', self.on_truth, 10)
        self.pose = None; self.run = None; self.n = 0; self.q = deque(); self.cmd = Twist(); self.t0 = 0; self.turned = 0.0
        self.create_timer(0.05, self.tick)

    def on_truth(self, m):
        p, q = m.pose.pose.position, m.pose.pose.orientation
        self.pose = (p.x, p.y, 2 * math.atan2(q.z, q.w))

    def now(self): return self.get_clock().now().nanoseconds / 1e9

    def on_image(self, m):
        if self.run is None: return
        self.n += 1
        if self.n % self.run[1]: return                              # «الكاميرا» أبطأ: خد صورة من كل كام
        img = np.frombuffer(bytes(m.data), np.uint8).reshape(m.height, m.width, 3)
        self.q.append((self.now() + self.run[2], bearing_of_ball(img)))  # القرار جاهز بعد التأخير، على الصورة دي

    def tick(self):
        if self.pose is None: return
        t = self.now()
        if self.run is None:
            if not TRIES: self.pub.publish(Twist()); return
            self.run = TRIES.pop(0)
            s = PoseStamped(); s.pose.position.x, s.pose.position.y = 0.8, 0.8; s.pose.orientation.z, s.pose.orientation.w = math.sin(-0.4), math.cos(-0.4)
            self.reset.publish(s); self.t0 = t; self.q.clear(); self.cmd = Twist(); self.turned = 0.0; self.last_th = None; return
        while self.q and self.q[0][0] <= t:                             # القرارات اللي خلصت معالجتها
            _, b = self.q.popleft(); c = Twist()
            if b is None: c.angular.z = 0.8                            # مش شايفها: لف دوّر
            else: c.angular.z = 2.5 * b; c.linear.x = 0.2 if abs(b) < 0.35 else 0.05
            self.cmd = c
        self.pub.publish(self.cmd)
        x, y, th = self.pose
        if self.last_th is not None: self.turned += abs((th - self.last_th + math.pi) % (2 * math.pi) - math.pi)
        self.last_th = th
        d = math.hypot(3.2 - x, 2.4 - y)
        if d < 0.2 or t - self.t0 > 40:
            self.get_logger().info(f'{self.run[0]:<26}: {"reached the ball" if d < 0.2 else "gave up"} in {t - self.t0:4.1f} s, turned {math.degrees(self.turned):4.0f}° on the way')
            self.run = None; self.pub.publish(Twist())


rclpy.init()
rclpy.spin(Chase())
`}};const Cs={teleop:{icon:"🎮",level:1,desc:"سوق بالأسهم، واكتب أوامر ros2 في التيرمنال، وnode بتحذّرك قبل ما تخبط.",look:"rqt_graph و ros2 topic echo /odom"},avoid:{icon:"🚧",level:1,desc:"الروبوت بيمشي، ولو فيه حاجة قدامه في الليزر بيلف.",look:"RViz: نقط الـ LaserScan"},line:{icon:"➖",level:1,desc:"3 حساسات تحت الروبوت بتشوف الخط الأسود، والروبوت بيمشي عليه.",look:"ros2 topic echo /line_sensors"},pid:{icon:"🎯",level:2,desc:"P و I و D على المسافة من الحيطة. غيّر المعاملات من التيرمنال وشوف الفرق في الرسم.",look:"rqt_plot: /distance_error"},wall:{icon:"🧱",level:2,desc:"يمشي والحيطة على يمينه على بعد ثابت، بشعاعين ليزر للمسافة والزاوية.",look:"ros2 param set /wall_follower ka 0.0"},goal:{icon:"📍",level:2,desc:"يروح لأربع نقط بالـ odometry. هل وصل فعلًا؟",look:"RViz مع Ground truth"},safety:{icon:"🛑",level:2,desc:"سوّاق متهوّر، و node أمان في النص بتفرمل قبل الخبطة. ملفين = برنامجين.",look:"rqt_graph: /cmd_vel_raw ← → /cmd_vel"},patrol:{icon:"🔁",level:2,desc:"دورية على ممرات المخزن ووقفة عند كل نقطة، لفة ورا لفة.",look:"RViz: الـ odometry بتبعد عن الحقيقة"},team:{icon:"🗺",level:3,desc:"اتنين nodes مع بعض: واحدة بتسوق، والتانية بترسم المسار والعوائق القريبة في RViz.",look:"RViz: Path و Marker"},mecanum:{icon:"🛞",level:2,desc:"روبوت بـ 4 عجل mecanum: يمشي جنب ومايل من غير ما يلف، ويلف حوالين نقطة وهو باصص لها. وبيطبع سرعة كل عجلة.",look:"rqt_plot: linear.x و linear.y"},ekf:{icon:"🎯",level:3,desc:"EKF بيدمج سرعة العجل والـ gyro والليزر على خريطة الأوضة. الـ odometry بتبعد، والـ EKF لأ.",look:"rqt_plot: /ekf/error و /odom_error"},mcl:{icon:"🎲",level:3,desc:"Particle filter: 400 تخمين في المتاهة، وبعد كام لفة كلهم بيتجمعوا عند الروبوت الحقيقي.",look:"RViz: الـ Marker البرتقاني (الجزيئات)"},mapping:{icon:"🗺",level:3,desc:"occupancy grid: كل شعاع ليزر بيقول «هنا فاضي» و«هنا حيطة». بالـ odometry الخريطة بتتلخبط، وبالحقيقة لأ.",look:"RViz: Map"},icp:{icon:"🧩",level:3,desc:"ICP: كل scan بيتركّب على اللي قبله، فالروبوت بيعرف اتحرك قد إيه من الليزر بدل العجل.",look:"rqt_plot: /icp_error و /odom_error"},slam:{icon:"🧭",level:3,desc:"SLAM صغير: بيبني الخريطة ويصلّح مكانه عليها في نفس الوقت.",look:"RViz: Map و Path"},astar:{icon:"⭐",level:3,desc:"A* بيخطط أقصر طريق آمن على خريطة المخزن (ومقارنة بـ Dijkstra)، و pure pursuit يمشي عليه.",look:"RViz: Path و Map"},nav2:{icon:"🧭",level:3,desc:"Nav2 صغير: action و costmap بطبقتين و A* و pure pursuit. الخريطة مافيهاش البراميل، والروبوت بيكتشفهم ويخطط تاني.",look:"RViz: Path و Map"},bc:{icon:"🧑‍🏫",level:3,desc:"المدرّس (wall follower) بيسوق دقيقة ونص، وشبكة عصبية صغيرة بتتعلم منه وبعدين بتسوق لوحدها. وفيه DAgger.",look:"output: الفرق عن المدرّس والخبطات"},qlearn:{icon:"🏆",level:3,desc:"Q-learning: الروبوت بيجرب ويخبط ويتعلم. بعد كام دقيقة بيمشي مسافات أطول من غير ما يخبط.",look:"output: خطوات قبل الخبطة"},lang:{icon:"🗣",level:3,desc:"اكتب للروبوت جملة بالعربي أو الإنجليزي: بيقسمها لمهارات (امشي، لف، دوّر على مكان فاضي، ارجع البيت)، ويسأل الليزر قبل كل مهارة «أقدر؟».",look:"output: الخطة وكل مهارة اتنفذت"},action:{icon:"📦",level:3,desc:"Action server بواجهة Nav2 و client بيبعت 3 أهداف، ويلغي واحد في النص.",look:"ros2 action list والـ output"},kin:{icon:"🛞",level:2,desc:"v و ω ← سرعة كل عجلة، ودايرة نص قطرها v/ω. الروبوت مايقدرش يمشي جنب.",look:"RViz مع Ground truth"},odom:{icon:"📏",level:3,desc:"نفس الـ ticks بتلات طرق تكامل (Euler و midpoint و arc)، وبمعدّلين. الغلط بيكبر مع الـ dt.",look:"output: الغلط بالسنتي لكل طريقة"},gyro:{icon:"🧭",level:3,desc:"مربع 3 لفات: الاتجاه من العجل بيبعد، ومن الـ gyro (بعد معايرة الـ bias) بيفضل مظبوط.",look:"rqt_plot: /imu"},pose:{icon:"📍",level:3,desc:"متحكم ρ و α و β: يوصل للنقطة وهو باصص في اتجاه معيّن، ويرجع لورا لو الهدف وراه.",look:"RViz مع Ground truth"},pursuit:{icon:"🎯",level:3,desc:"مسار موجة و3 قيم lookahead. قريب = دقيق، بعيد = ناعم بس بيقطع المنحنيات.",look:"output: الـ cross-track error"},limits:{icon:"⚖️",level:2,desc:"الأمر أكبر من قدرة العجلة: تقص كل عجلة لوحدها (الدايرة تكبر) ولا تصغّر الاتنين بنفس النسبة (نفس الدايرة)؟",look:"output: نص قطر الدايرة"},calib:{icon:"🔧",level:2,desc:"الروبوت بيميل وهو ماشي مستقيم. نقيس الميل ونحسب trim، ونعيد لحد ما يمشي مستقيم.",look:"output: الانحراف في كل جولة"},turn:{icon:"↪️",level:2,desc:"تلات متحكمات للاتجاه: P هادي، و P قوي بيعدّي الهدف، و PD بالـ gyro بيفرمل قبل ما يوصل.",look:"output: الـ overshoot وزمن الاستقرار"},relay:{icon:"🔁",level:3,desc:"الروبوت بيتذبذب لوحده حوالين الهدف، ومن الذبذبة بنحسب Ku و Tu، وبعدين Kp و Kd بقواعد Ziegler–Nichols.",look:"output: Ku و Tu والنتيجة"},linepd:{icon:"🏁",level:3,desc:"3 حساسات بس. P بطيء، و P سريع، و PD سريع، و PD بيهدّي في الكورنر: مين بيفضل على الخط؟",look:"output: البعد عن الخط من الحقيقة"},ball:{icon:"📷",level:2,desc:"الروبوت بيلف لحد ما يشوف الكورة البرتقاني، ويقيس اتجاهها بـ 3 دقات صورة. والـ mask بيظهر في تاب 📷 الكاميرا.",look:"📷 الكاميرا: /ball/mask"},chase:{icon:"⚽",level:3,desc:"3 تجارب: 10 صور طازة، و 10 صور عمرها 0.4 ثانية، و 2.5 صورة طازة. مين يوصل أسرع ومن غير لف؟",look:"output: الوقت والدوران"}},l=e=>document.getElementById(e),P=e=>{const s=l("toast");s.textContent=e,s.hidden=!1,clearTimeout(P.t),P.t=setTimeout(()=>{s.hidden=!0},2600)};if(!self.crossOriginIsolated&&"serviceWorker"in navigator&&location.protocol!=="file:"){let e=!1;try{e=sessionStorage.getItem("coi-tried-sim")==="1"}catch{}if(!e){try{sessionStorage.setItem("coi-tried-sim","1")}catch{}navigator.serviceWorker.register("/coi-sw.js",{scope:"/"}).then(s=>{s.active&&!navigator.serviceWorker.controller?location.reload():navigator.serviceWorker.ready.then(()=>location.reload())}).catch(()=>{})}}const ke=!!self.crossOriginIsolated;document.documentElement.classList.add("labDark");const is=()=>{if(innerWidth<=900){l("sim").style.height="";return}l("sim").style.height=Math.max(620,innerHeight-l("sim").getBoundingClientRect().top-scrollY)+"px"};is();addEventListener("resize",is);let fs="/vendor/pyodide/";{const e=new URLSearchParams(location.search).get("pyo");e&&/^\/[^/]/.test(e)&&(fs=location.origin+e.replace(/\/?$/,"/"))}const Fs=(e,s,t,o)=>[[e,s,e+t,s],[e+t,s,e+t,s+o],[e+t,s+o,e,s+o],[e,s+o,e,s]],V=(e,s)=>Fs(0,0,e,s),We={empty:{name:"غرفة فاضية",size:[6,6],walls:V(6,6),boxes:[],cylinders:[],balls:[],lines:[],start:[1,1,0]},corridor:{name:"ممر فيه لفّات",size:[8,5],walls:[...V(8,5),[0,1.2,6.2,1.2],[1.8,2.5,8,2.5],[0,3.8,6.2,3.8]],boxes:[],cylinders:[],balls:[],lines:[],start:[.6,.6,0]},maze:{name:"متاهة",size:[6,6],walls:[...V(6,6),[1.5,0,1.5,4.5],[3,1.5,3,6],[4.5,0,4.5,4.5],[1.5,4.5,2.4,4.5],[3.6,1.5,4.5,1.5]],boxes:[],cylinders:[],balls:[],lines:[],start:[.7,.7,Math.PI/2],goal:[5.3,5.3]},warehouse:{name:"مخزن",size:[10,8],walls:V(10,8),boxes:[[1.5,1.5,2.5,.6],[1.5,3.7,2.5,.6],[1.5,5.9,2.5,.6],[5.5,1.5,3,.6],[5.5,3.7,3,.6],[5.5,5.9,3,.6]],cylinders:[[4.8,4,.15],[9,.8,.2],[.6,7.2,.2]],balls:[],lines:[],start:[.6,.6,0]},arena:{name:"ملعب كورة",size:[5,4],walls:V(5,4),boxes:[],cylinders:[[1.2,2.8,.12],[3.8,1.1,.12]],balls:[[3.2,2.4,.05,"#FF8A1F"]],lines:[],start:[.8,.8,0]},line:{name:"تراك خط أسود",size:[6,4],walls:V(6,4),boxes:[],cylinders:[],balls:[],lines:[[[1,1],[5,1],[5.6,1.6],[5.6,2.4],[5,3],[1,3],[.4,2.4],[.4,1.6],[1,1]]],start:[1.6,1,0]}},_e={burger:{radius:.105,lidar:{x:-.032,range_max:3.5},sonar:{x:.09}},fast:{radius:.12,lidar:{x:0,range_max:8},sonar:{x:.11}},mecanum:{radius:.14,mec:!0,lidar:{x:0,range_max:6},sonar:{x:.13}}};let Te={};try{Te=JSON.parse(localStorage.getItem("robosim-worlds")||"{}")}catch{}const He=()=>({...We,...Object.fromEntries(Object.entries(Te).map(([e,s])=>["my:"+e,s]))});let re="warehouse",c=structuredClone(We[re]),b={},L=null;try{const e=JSON.parse(localStorage.getItem("robosim-files")||"null");e&&Object.keys(e).length&&(b=e)}catch{}Object.keys(b).length||(b={..._.avoid.files});L=Object.keys(b)[0];const Se=zs(l("editor"),{doc:b[L],onRun:()=>us(),onChange:e=>{b[L]=e,le()}}),le=()=>{try{localStorage.setItem("robosim-files",JSON.stringify(b))}catch{}};function ue(e){Se.view.dispatch({changes:{from:0,to:Se.view.state.doc.length,insert:e}})}function oe(){const e=l("ftabs");e.innerHTML="";for(const t of Object.keys(b)){const o=document.createElement("button");o.className=t===L?"on":"",o.innerHTML="🐍 "+t+(Object.keys(b).length>1?'<span class="x" title="امسح الملف">✕</span>':""),o.onclick=n=>{if(n.target.classList.contains("x")){confirm("أمسح "+t+"؟")&&(delete b[t],L===t&&(L=Object.keys(b)[0]),ue(b[L]),le(),oe());return}L=t,ue(b[t]),oe()},o.ondblclick=async()=>{const n=await as("اسم الملف",t);if(!n||n===t||b[n])return;const r=/\.py$/.test(n)?n:n+".py";b[r]=b[t],delete b[t],L=r,le(),oe()},e.appendChild(o)}const s=document.createElement("button");s.textContent="＋ node",s.title="ملف جديد = برنامج ROS 2 جديد",s.onclick=()=>{let t=1;for(;b["node"+t+".py"];)t++;const o="node"+t+".py";b[o]=`import rclpy
from rclpy.node import Node


class MyNode(Node):
    def __init__(self):
        super().__init__('node${t}')
        self.create_timer(1.0, self.tick)

    def tick(self):
        self.get_logger().info('hello from node${t}')


rclpy.init()
rclpy.spin(MyNode())
`,L=o,ue(b[o]),le(),oe()},e.appendChild(s)}oe();function Bs(e){const s=_[e];s&&(R&&Ye(),b={...s.files},L=Object.keys(b)[0],ue(b[L]),le(),oe(),$e(s.world),s.plots&&(G.length=0,G.push(...s.plots)),P("✨ "+s.name+": دوس ▶ شغّل"))}const Ds={1:"🟢 مبتدئ",2:"🟡 متوسط",3:"🔴 متقدم"};function ps(){let e="";for(const s of[1,2,3]){e+=`<div class="exLvl">${Ds[s]}</div>`;for(const[t,o]of Object.entries(Cs).filter(([,n])=>n.level===s)){const n=_[t],r=He()[n.world];e+=`<button class="exCard" data-k="${t}"><span class="t"><span class="ic">${o.icon}</span>${n.name}</span><span class="d">${o.desc}</span>
        <span class="m"><span>🌍 ${r?r.name:n.world}</span><span dir="ltr">${Object.keys(n.files).length} × .py</span></span><span class="lk">👀 ${o.look}</span></button>`}}l("exGrid").innerHTML=e,l("exGrid").querySelectorAll(".exCard").forEach(s=>s.onclick=()=>{l("exDlg").close(),Bs(s.dataset.k)})}l("exBtn").onclick=()=>{ps(),l("exDlg").showModal()};l("exClose").onclick=()=>l("exDlg").close();l("exDlg").addEventListener("click",e=>{e.target===l("exDlg")&&l("exDlg").close()});function ms(){const e=l("worldSel");e.innerHTML="";for(const[s,t]of Object.entries(He()))e.insertAdjacentHTML("beforeend",`<option value="${s}">${s.startsWith("my:")?"⭐ ":""}${t.name}</option>`);e.value=re}function $e(e){const s=He()[e];s&&(re=e,c=structuredClone(s),l("worldSel").value=e,ne=[],Re=[],x=null,ae(),D&&Ze(),Je())}{const e=new URLSearchParams(location.search).get("ex");e&&_[e]&&(b={..._[e].files},L=Object.keys(b)[0],ue(b[L]),oe(),re=_[e].world,c=structuredClone(We[re]),_[e].robot&&(l("robotSel").value=_[e].robot))}ms();l("worldSel").onchange=()=>{R&&Ye(),$e(l("worldSel").value)};let ye=null,Xe=!1,R=!1,ce=null,os=null,J=null,x=null,ne=[],Re=[],E=null,de={},Ge=[],Ke=[],Ve={};const Ne=[];function B(e){R&&(Ne.push(JSON.stringify(e)),cs())}function cs(){if(!J||!Ne.length)return;const e=new Int32Array(J,0,2);if(Atomics.load(e,0)!==0)return;const s=new TextEncoder().encode(Ne.shift());new Uint8Array(J,8,s.length).set(s),Atomics.store(e,1,s.length),Atomics.store(e,0,1),Atomics.notify(new Int32Array(J,0,1),0)}setInterval(cs,15);function js(){ke&&(ce=new SharedArrayBuffer(12),os=new SharedArrayBuffer(16384),J=new SharedArrayBuffer(65536)),ye=new Worker(new URL("/assets/py-worker-Ci2YzqY4.js",import.meta.url),{type:"module"}),ye.onmessage=e=>{const s=e.data;if(s.type==="ready"){Xe=!0,l("runBtn").disabled=!1,be(ke?"جاهز":"جاهز (من غير SharedArrayBuffer: التيرمنال والإيقاف المؤقت مش هيشتغلوا)");return}if(s.type==="fail"){be("مقدرناش نحمّل بايثون");return}if(s.type==="out"){ls(s.s,s.err);return}if(s.type==="simterm"){Q(s.s);return}if(s.type==="simframe"){Is(JSON.parse(s.s));return}s.type==="done"&&(R=!1,hs(),ds(),be(s.error?"وقف بغلطة":"وقف"),s.error&&!/KeyboardInterrupt/.test(s.error.msg)&&ls(`
`+s.error.msg.split(`
`).slice(-6).join(`
`)+`
`,!0))},ye.postMessage({type:"init",url:fs,ctl:ce,inp:os,sim:J})}js();const be=e=>{l("status").textContent=e};function ds(){l("runBtn").disabled=R||!Xe,l("stopBtn").disabled=!R,l("pauseBtn").disabled=l("stepBtn").disabled=!R||!ke}function us(){if(!Xe||R)return;b[L]=Se.get(),le();const e={...c},s=`import robo_sim, json
robo_sim.launch(json.loads(${JSON.stringify(JSON.stringify(b))}), world=json.loads(${JSON.stringify(JSON.stringify(e))}), robot=${JSON.stringify(l("robotSel").value)}, rtf=${+l("rtf").value})
`;R=!0,fe=!1,l("pauseBtn").textContent="⏸",ne=[],Re=[],E=null,Ge=[],Ke=[],Ve={},de={},G.forEach(t=>de[t]=[]),l("out").textContent="",Q(`
# ▶ `+Object.keys(b).join(" + ")+" · العالم: "+c.name+`
`),ce&&(new Uint8Array(ce,0,1)[0]=0),hs(),tt(),ye.postMessage({type:"run",code:s}),ds(),be("شغّال"),setTimeout(()=>{G.forEach(t=>B({op:"plot",spec:t})),T==="cam"&&B({op:"image",topic:l("camTopic").value||"/camera/image_raw"})},1500)}let Be=0;function Ye(){R&&(B({op:"stop"}),clearTimeout(Be),Be=setTimeout(()=>{R&&ce&&(new Uint8Array(ce,0,1)[0]=2)},1500))}function hs(){Ne.length=0,clearTimeout(Be),J&&Atomics.store(new Int32Array(J,0,2),0,0)}l("runBtn").onclick=us;l("stopBtn").onclick=Ye;let fe=!1;l("pauseBtn").onclick=()=>{fe=!fe,B({op:fe?"pause":"resume"}),l("pauseBtn").textContent=fe?"▶":"⏸"};l("stepBtn").onclick=()=>{fe=!0,l("pauseBtn").textContent="▶",B({op:"step",dt:.1})};l("rtf").onchange=()=>B({op:"rtf",v:+l("rtf").value});function ls(e,s){const t=l("out"),o=document.createElement("span");(s||/\[(WARN|ERROR)\]/.test(e))&&(o.className="err"),o.textContent=e,t.appendChild(o),t.childNodes.length>800&&t.removeChild(t.firstChild),t.scrollTop=1e9}function Q(e,s){const t=l("termOut"),o=document.createElement("span");for(s&&(o.className=s),o.textContent=e,t.appendChild(o);t.childNodes.length>1500;)t.removeChild(t.firstChild);l("termBox").scrollTop=1e9}const he=[];let se=0;Q(`# تيرمنال ros2: جرّب ros2 topic list، ros2 topic echo /odom، ros2 topic hz /scan، ros2 node info /robo_sim، ros2 interface show sensor_msgs/msg/LaserScan
# Ctrl+C يوقّف echo و hz و pub
`);l("termForm").onsubmit=e=>{e.preventDefault();const s=l("termIn").value.trim();if(s){if(he.push(s),se=he.length,l("termIn").value="",Q("$ "+s+`
`,"cmd"),s==="clear"){l("termOut").textContent="";return}if(!R){Q(`(شغّل المحاكاة الأول ▶: الأوامر بتكلّم الـ ROS graph وهو شغال)
`,"err");return}if(!ke){Q(`(التيرمنال محتاج SharedArrayBuffer: حدّث الصفحة)
`,"err");return}B({op:"cli",line:s})}};l("termIn").onkeydown=e=>{if(e.key==="ArrowUp"&&se>0)se--,l("termIn").value=he[se],e.preventDefault();else if(e.key==="ArrowDown")se=Math.min(he.length,se+1),l("termIn").value=he[se]||"",e.preventDefault();else if(e.key==="c"&&e.ctrlKey)B({op:"cli",line:"^C"}),e.preventDefault();else if(e.key==="Tab"){e.preventDefault();const s=l("termIn").value,t=s.split(" ").pop(),o=Object.keys(E&&E.topics||{}).concat((E&&E.nodes||[]).map(n=>"/"+n)).filter(n=>n.startsWith(t));o.length===1?l("termIn").value=s.slice(0,s.length-t.length)+o[0]+" ":o.length&&Q(o.join("  ")+`
`)}};document.querySelectorAll(".btabs [role=tab]").forEach(e=>e.onclick=()=>{document.querySelectorAll(".btabs [role=tab]").forEach(s=>s.setAttribute("aria-selected",s===e)),l("termBox").hidden=e.dataset.b!=="term",l("out").hidden=e.dataset.b!=="out"});l("clrBtn").onclick=()=>{l("termOut").textContent="",l("out").textContent=""};function Is(e){if(e.kind!=="world"){x=e,E=e.graph||E,e.truth_path&&(ne=e.truth_path),e.odom_path&&(Re=e.odom_path),Ge=e.markers||[],Ke=e.paths||[];for(const s of e.maps||[])Ve[s.topic]=s;for(const[s,t]of Object.entries(e.plots||{}))de[s]=t;e.images&&Js(e.images),e.image&&Qs(e.image),l("clock").textContent="t = "+e.t.toFixed(2)+" s"+(e.paused?" ⏸":"")+(e.rtf!==1?" ×"+e.rtf:""),l("hud").textContent=`v ${e.v.toFixed(2)} m/s   ω ${e.w.toFixed(2)} rad/s
truth (${e.truth[0].toFixed(2)}, ${e.truth[1].toFixed(2)}, ${(e.truth[2]*180/Math.PI).toFixed(0)}°)
odom  (${e.odom[0].toFixed(2)}, ${e.odom[1].toFixed(2)}, ${(e.odom[2]*180/Math.PI).toFixed(0)}°)`+(e.bump?`
💥 bumper`:""),T==="graph"&&es(),Ys(),ot(e)}}setInterval(()=>{Je(),T==="plot"&&Us()},40);let T="world",D=!1,$=!1;const X=l("cvWorld"),j=l("cvRviz");let g=60,Oe=20,Le=20;function Ue(e){const s=e.getBoundingClientRect(),t=devicePixelRatio||1;return(e.width!==Math.round(s.width*t)||e.height!==Math.round(s.height*t))&&(e.width=Math.round(s.width*t),e.height=Math.round(s.height*t)),t}const Ws=()=>innerWidth<=760?112:0;function ae(){const e=l("vbody").getBoundingClientRect(),s=Ws(),[t,o]=c.size;g=Math.max(14,Math.min((e.width-24)/t,(e.height-24-s)/o)),Oe=(e.width-t*g)/2,Le=s+(e.height-s-o*g)/2}addEventListener("resize",()=>{if(ae(),I){const e=l("three").getBoundingClientRect();I.setSize(e.width,e.height),H.aspect=e.width/e.height,H.updateProjectionMatrix()}});const u=e=>Oe+e*g,h=e=>l("vbody").getBoundingClientRect().height-Le-e*g;function Pe(e,s,t,o,n,r,a){if(e.save(),e.translate(u(s),h(t)),e.rotate(-o),e.globalAlpha=a?.45:1,_e[l("robotSel").value].mec){const i=r*.72*g;e.fillStyle=n,e.fillRect(-i,-i*.85,2*i,1.7*i),e.fillStyle="#0B1020";for(const[m,p]of[[1,1],[1,-1],[-1,1],[-1,-1]])e.fillRect(m*i*.62-i*.3,p*i*.98-i*.14,i*.6,i*.28);e.strokeStyle="#FFD43B",e.lineWidth=1.2;for(const[m,p]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const k=m*i*.62,A=p*i*.98,d=m*p;e.beginPath(),e.moveTo(k-i*.2,A-d*i*.1),e.lineTo(k+i*.2,A+d*i*.1),e.stroke()}}else e.fillStyle=n,e.beginPath(),e.arc(0,0,r*g,0,7),e.fill(),e.fillStyle="#0B1020",e.fillRect(-r*.6*g,-r*1.05*g,r*1.2*g,r*.28*g),e.fillRect(-r*.6*g,r*.77*g,r*1.2*g,r*.28*g);e.strokeStyle="#fff",e.lineWidth=2,e.beginPath(),e.moveTo(0,0),e.lineTo(r*g,0),e.stroke(),e.restore()}function Hs(e,s,t){const[o,n]=s.size;e.fillStyle="#EEF1F8",e.fillRect(u(0),h(n),o*g,n*g),e.strokeStyle="#D8DEEE",e.lineWidth=1,e.beginPath();for(let r=0;r<=o*2;r++)e.moveTo(u(r/2),h(0)),e.lineTo(u(r/2),h(n));for(let r=0;r<=n*2;r++)e.moveTo(u(0),h(r/2)),e.lineTo(u(o),h(r/2));e.stroke(),e.lineCap="round";for(const r of s.lines||[])e.strokeStyle="#111",e.lineWidth=Math.max(2,.036*g),e.beginPath(),r.forEach(([a,i],m)=>m?e.lineTo(u(a),h(i)):e.moveTo(u(a),h(i))),e.stroke();e.strokeStyle="#3A4466",e.lineWidth=Math.max(3,.05*g),e.beginPath();for(const[r,a,i,m]of s.walls)e.moveTo(u(r),h(a)),e.lineTo(u(i),h(m));e.stroke(),e.fillStyle="#8B95B8";for(const[r,a,i,m]of s.boxes||[])e.fillRect(u(r),h(a+m),i*g,m*g);e.fillStyle="#7884AA";for(const[r,a,i]of s.cylinders||[])e.beginPath(),e.arc(u(r),h(a),i*g,0,7),e.fill();s.goal&&(e.strokeStyle="#18B37E",e.lineWidth=3,e.beginPath(),e.arc(u(s.goal[0]),h(s.goal[1]),.15*g,0,7),e.stroke())}function we(e,s,t,o,n){!s||s.length<2||(e.strokeStyle=t,e.lineWidth=o,e.setLineDash(n||[]),e.beginPath(),s.forEach(([r,a],i)=>i?e.lineTo(u(r),h(a)):e.moveTo(u(r),h(a))),e.stroke(),e.setLineDash([]))}function Je(){T==="world"&&!D?$s():T==="world"&&D?Vs():T==="rviz"&&Qe()}function $s(){const e=Ue(X),s=X.getContext("2d");s.setTransform(e,0,0,e,0,0),s.clearRect(0,0,X.width,X.height),ae(),Hs(s,c);const t=_e[l("robotSel").value];if(x){const[o,n,r]=x.truth;if(x.scan){s.strokeStyle="rgba(255,60,60,.18)",s.lineWidth=1,s.beginPath();const a=o+t.lidar.x*Math.cos(r),i=n+t.lidar.x*Math.sin(r);x.scan.r.forEach((m,p)=>{if(m<0||p%3)return;const k=r+x.scan.a0+p*x.scan.da;s.moveTo(u(a),h(i)),s.lineTo(u(a+m*Math.cos(k)),h(i+m*Math.sin(k)))}),s.stroke()}we(s,ne,"#18B37E",2);for(const[a,i,m,p]of x.balls||[])s.fillStyle=p,s.beginPath(),s.arc(u(a),h(i),m*g,0,7),s.fill();Pe(s,o,n,r,"#5B3DF5",t.radius)}else{for(const[a,i,m,p]of c.balls||[])s.fillStyle=p,s.beginPath(),s.arc(u(a),h(i),m*g,0,7),s.fill();const[o,n,r]=c.start;Pe(s,o,n,r,"#5B3DF5",t.radius)}$&&st(s)}const O={grid:!0,robot:!0,tf:!0,scan:!0,odomPath:!0,truth:!1,paths:!0,markers:!0,maps:!0,fixed:"odom"};function Xs(){const e=l("rvizOpts");e.innerHTML='<b>Global Options</b><label>Fixed Frame <select id="rvFixed"><option>odom</option><option value="world">world (ground truth)</option></select></label><b>Displays</b>'+[["grid","Grid"],["robot","RobotModel"],["tf","TF"],["scan","LaserScan /scan"],["odomPath","Odometry (trail)"],["truth","Ground truth (ghost)"],["paths","Path"],["markers","Marker"],["maps","Map"]].map(([s,t])=>`<label><input type="checkbox" data-k="${s}" ${O[s]?"checked":""}> ${t}</label>`).join(""),e.querySelectorAll("input").forEach(s=>s.onchange=()=>{O[s.dataset.k]=s.checked}),l("rvFixed").value=O.fixed,l("rvFixed").onchange=()=>{O.fixed=l("rvFixed").value}}Xs();function Qe(){const e=Ue(j),s=j.getContext("2d");s.setTransform(e,0,0,e,0,0),ae();const t=j.width/e,o=j.height/e;if(s.fillStyle="#303040",s.fillRect(0,0,t,o),O.grid){s.strokeStyle="#4A4A5C",s.lineWidth=1,s.beginPath();for(let p=-20;p<=40;p++)s.moveTo(u(p),0),s.lineTo(u(p),o),s.moveTo(0,h(p)),s.lineTo(t,h(p));s.stroke()}for(const p of Object.values(Ve))O.maps&&Ks(s,p);if(!x){s.fillStyle="#AAB",s.font="14px system-ui",s.fillText("شغّل المحاكاة ▶ عشان RViz يستقبل /tf و /scan و /odom",20,30);return}const n=O.fixed==="world",[r,a,i]=n?x.truth:x.odom,m=_e[l("robotSel").value];if(O.truth&&!n&&Pe(s,x.truth[0],x.truth[1],x.truth[2],"#18B37E",m.radius,!0),O.odomPath&&we(s,n?ne:Re,"#FF3B30",2),O.truth&&!n&&we(s,ne,"rgba(24,179,126,.6)",2,[6,5]),O.scan&&x.scan){s.fillStyle="#FF2020";const p=r+m.lidar.x*Math.cos(i),k=a+m.lidar.x*Math.sin(i);x.scan.r.forEach((A,d)=>{if(A<0)return;const f=i+x.scan.a0+d*x.scan.da;s.fillRect(u(p+A*Math.cos(f))-1.5,h(k+A*Math.sin(f))-1.5,3,3)})}if(O.paths)for(const p of Ke)we(s,p.pts,"#49C2FF",2);if(O.markers)for(const p of Ge)Gs(s,p);O.robot&&Pe(s,r,a,i,"#C9CED8",m.radius),O.tf&&(qe(s,0,0,0,"odom",.5),qe(s,r,a,i,"base_footprint",.25,14),qe(s,r+m.lidar.x*Math.cos(i),a+m.lidar.x*Math.sin(i),i,"base_scan",.15,-4))}function qe(e,s,t,o,n,r,a=-4){e.lineWidth=2.5,e.strokeStyle="#FF4040",e.beginPath(),e.moveTo(u(s),h(t)),e.lineTo(u(s+r*Math.cos(o)),h(t+r*Math.sin(o))),e.stroke(),e.strokeStyle="#40E040",e.beginPath(),e.moveTo(u(s),h(t)),e.lineTo(u(s-r*Math.sin(o)),h(t+r*Math.cos(o))),e.stroke(),e.fillStyle="#E8E8F0",e.font="11px ui-monospace, monospace",e.fillText(n,u(s)+6,h(t)+a)}function Gs(e,s){const t=`rgba(${s.color[0]*255|0},${s.color[1]*255|0},${s.color[2]*255|0},${s.color[3]||1})`;if(e.fillStyle=t,e.strokeStyle=t,s.type===8||s.type===7||s.type===6)for(const[o,n]of s.pts){const r=Math.max(2,(s.sx||.05)*g);e.fillRect(u(o)-r/2,h(n)-r/2,r,r)}else if(s.type===4||s.type===5)e.lineWidth=Math.max(1,(s.sx||.02)*g),e.beginPath(),s.pts.forEach(([o,n],r)=>r&&(s.type===4||r%2)?e.lineTo(u(o),h(n)):e.moveTo(u(o),h(n))),e.stroke();else if(s.type===2||s.type===3)e.beginPath(),e.arc(u(s.x),h(s.y),Math.max(3,(s.sx||.1)*g/2),0,7),e.fill();else if(s.type===1){const o=(s.sx||.1)*g,n=(s.sy||.1)*g;e.fillRect(u(s.x)-o/2,h(s.y)-n/2,o,n)}else s.type===9?(e.font="13px system-ui",e.fillText(s.text,u(s.x),h(s.y))):s.type===0&&(e.lineWidth=3,e.beginPath(),e.moveTo(u(s.x),h(s.y)),e.lineTo(u(s.x+(s.sx||.3)),h(s.y)),e.stroke())}function Ks(e,s){if(!s._img){const t=document.createElement("canvas");t.width=s.w,t.height=s.h;const o=t.getContext("2d"),n=o.createImageData(s.w,s.h);for(let r=0;r<s.h;r++)for(let a=0;a<s.w;a++){const i=s.data[r*s.w+a],m=((s.h-1-r)*s.w+a)*4,p=i<0?128:255-i*2.55;n.data[m]=n.data[m+1]=n.data[m+2]=p,n.data[m+3]=200}o.putImageData(n,0,0),s._img=t}e.imageSmoothingEnabled=!1,e.drawImage(s._img,u(s.ox),h(s.oy+s.h*s.res),s.w*s.res*g,s.h*s.res*g)}let I=null,q=null,H=null,xe=null,te=null,De=null,je=[];function Ze(){const e=l("three"),s=e.getBoundingClientRect();I||(I=new bs({antialias:!0}),I.setPixelRatio(devicePixelRatio||1),e.appendChild(I.domElement),H=new ws(50,1,.05,100),xe=new xs(H,I.domElement)),I.setSize(s.width||600,s.height||400),H.aspect=(s.width||600)/(s.height||400),H.updateProjectionMatrix(),q=new vs,q.background=new ks("#BFD3F2"),q.add(new Ts(16777215,4478310,1.1));const t=new Ss(16777215,1);t.position.set(3,-4,8),q.add(t);const[o,n]=c.size,r=new W(new ts(o,n),new K({color:"#E4E8F2"}));r.position.set(o/2,n/2,0),q.add(r);const a=new Ns(Math.max(o,n),Math.max(o,n)*2,12107990,13489123);a.rotation.x=Math.PI/2,a.position.set(Math.max(o,n)/2,Math.max(o,n)/2,.001),q.add(a);const i=new K({color:"#7782A8"});for(const[d,f,y,v]of c.walls){const N=Math.hypot(y-d,v-f)||.01,z=new W(new Me(N,.05,.3),i);z.position.set((d+y)/2,(f+v)/2,.15),z.rotation.z=Math.atan2(v-f,y-d),q.add(z)}for(const[d,f,y,v]of c.boxes||[]){const N=new W(new Me(y,v,.45),new K({color:"#B98A55"}));N.position.set(d+y/2,f+v/2,.225),q.add(N)}for(const[d,f,y]of c.cylinders||[]){const v=new W(new ze(y,y,.5,24),new K({color:"#5D6B9E"}));v.rotation.x=Math.PI/2,v.position.set(d,f,.25),q.add(v)}for(const d of c.lines||[])for(let f=1;f<d.length;f++){const[y,v]=d[f-1],[N,z]=d[f],ie=Math.hypot(N-y,z-v),ee=new W(new ts(ie,.036),new Ps({color:"#111"}));ee.position.set((y+N)/2,(v+z)/2,.002),ee.rotation.z=Math.atan2(z-v,N-y),q.add(ee)}je=(c.balls||[]).map(([d,f,y,v])=>{const N=new W(new Rs(y,20,14),new K({color:v}));return N.position.set(d,f,y),q.add(N),N});const m=_e[l("robotSel").value];te=new Os;const p=new W(new ze(m.radius,m.radius,.12,32),new K({color:"#2A2F3E"}));p.rotation.x=Math.PI/2,p.position.z=.08,te.add(p);const k=new W(new ze(.035,.035,.03,20),new K({color:"#5B3DF5"}));k.rotation.x=Math.PI/2,k.position.set(m.lidar.x,0,.16),te.add(k);const A=new W(new Me(.05,.02,.02),new K({color:"#FFD43B"}));A.position.set(m.radius-.02,0,.15),te.add(A),q.add(te),De=new Ls(new Es,new As({color:16719904,size:.035})),q.add(De),H.up.set(0,0,1),H.position.set(o/2,-n*.55,Math.max(o,n)*.95),xe.target.set(o/2,n/2,0),xe.update()}function Vs(){I||Ze();const[e,s,t]=x?x.truth:c.start;if(te.position.set(e,s,0),te.rotation.z=t,x&&x.scan){const o=_e[l("robotSel").value],n=e+o.lidar.x*Math.cos(t),r=s+o.lidar.x*Math.sin(t),a=[];x.scan.r.forEach((i,m)=>{if(i<0)return;const p=t+x.scan.a0+m*x.scan.da;a.push(n+i*Math.cos(p),r+i*Math.sin(p),.17)}),De.geometry.setAttribute("position",new Ms(a,3))}x&&(x.balls||[]).forEach((o,n)=>je[n]&&je[n].position.set(o[0],o[1],o[2])),xe.update(),I.render(q,H)}l("dimBtn").onclick=()=>{D=!D,l("dimBtn").textContent=D?"2D":"3D",l("three").hidden=!D||T!=="world",l("cvWorld").hidden=D||T!=="world",D&&($=!1,l("editBtn").classList.remove("on"),l("edTools").hidden=!0,Ze())};let Ce=!0;function es(){if(!E){l("graphBox").innerHTML='<p style="padding:20px;color:#8E9AC2">شغّل المحاكاة ▶ عشان تشوف الـ nodes والـ topics</p>';return}const e=/^\/(tf|tf_static|clock|robot_description|joint_states|parameter_events|rosout)$/,s=Object.entries(E.topics).filter(([d])=>!Ce||!e.test(d)),t=E.nodes,o=t.filter(d=>s.some(([,f])=>f.pub.includes(d))&&!s.some(([,f])=>f.sub.includes(d))),n=t.filter(d=>o.includes(d)||d==="robo_sim"),r=t.filter(d=>!n.includes(d)),a=46,i=Math.max(n.length,r.length,s.length)*a+60,m=Math.max(760,l("graphBox").clientWidth-4),p={};n.forEach((d,f)=>p["n:"+d]=[110,50+f*a*Math.max(1,s.length/Math.max(1,n.length))]),r.forEach((d,f)=>p["n:"+d]=[m-110,50+f*a*Math.max(1,s.length/Math.max(1,r.length))]),s.forEach(([d],f)=>p["t:"+d]=[m/2,40+f*a]);let k=`<svg width="${m}" height="${i}" font-family="ui-monospace, monospace" font-size="12"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#8E9AC2"/></marker></defs>`;const A=(d,f,y)=>{const[v,N]=p[d],[z,ie]=p[f],ee=v+(z>v?85:-85),Ae=z+(z>v?-95:95);k+=`<path d="M${ee},${N} C${(ee+Ae)/2},${N} ${(ee+Ae)/2},${ie} ${Ae},${ie}" fill="none" stroke="${y}" stroke-width="1.4" marker-end="url(#ah)"/>`};for(const[d,f]of s){for(const y of f.pub)p["n:"+y]&&A("n:"+y,"t:"+d,"#5B7BD5");for(const y of f.sub)p["n:"+y]&&A("t:"+d,"n:"+y,"#18B37E")}for(const d of t){const[f,y]=p["n:"+d];k+=`<ellipse cx="${f}" cy="${y}" rx="88" ry="17" fill="#1D2542" stroke="#7B5CFF"/><text x="${f}" y="${y+4}" text-anchor="middle" fill="#E6EBFF">/${d}</text>`}for(const[d,f]of s){const[y,v]=p["t:"+d];k+=`<rect x="${y-95}" y="${v-15}" width="190" height="30" rx="4" fill="#10162B" stroke="#3A4A7A"/><text x="${y}" y="${v+4}" text-anchor="middle" fill="#B8C4FF">${d}</text><title>${f.type}</title>`}k+="</svg>",l("graphBox").innerHTML=`<div style="padding:6px 10px;color:#8E9AC2;font:12px system-ui;direction:rtl"><label><input type="checkbox" id="gDbg" ${Ce?"checked":""}> اخفي الـ topics بتاعة النظام (tf و clock…)</label> · الأزرق: publish، والأخضر: subscribe</div>`+k,l("gDbg").onchange=()=>{Ce=l("gDbg").checked,es()}}const G=["/odom.twist.twist.linear.x","/cmd_vel.linear.x"];{const e=new URLSearchParams(location.search).get("ex");e&&_[e]&&_[e].plots&&(G.length=0,G.push(..._[e].plots))}{let e=null;try{e=localStorage.getItem("robosim-files")}catch{}!e&&!new URLSearchParams(location.search).get("ex")&&setTimeout(()=>{ps(),l("exDlg").showModal()},300)}const ge=["#FF5A5A","#49C2FF","#18B37E","#FFD43B","#B48CFF","#FF8A1F"];function Ys(){if(!E)return;const e=l("plotList");if(e.dataset.n===String(Object.keys(E.topics).length))return;e.dataset.n=Object.keys(E.topics).length;const s={"nav_msgs/msg/Odometry":["/pose/pose/position/x","/pose/pose/position/y","/twist/twist/linear/x","/twist/twist/angular/z"],"geometry_msgs/msg/Twist":["/linear/x","/angular/z"],"sensor_msgs/msg/Imu":["/angular_velocity/z","/linear_acceleration/x"],"sensor_msgs/msg/Range":["/range"]};e.innerHTML=Object.entries(E.topics).flatMap(([t,o])=>(s[o.type]||[]).map(n=>`<option value="${t}${n}">`)).join("")}l("plotForm").onsubmit=e=>{e.preventDefault();const s=l("plotIn").value.trim();if(!s)return;const o=Object.keys(E&&E.topics||{}).filter(r=>s.startsWith(r+"/")).sort((r,a)=>a.length-r.length)[0];if(!o){P("اكتب topic موجود، زي /odom/twist/twist/linear/x");return}const n=o+"."+s.slice(o.length+1).split("/").join(".");G.includes(n)||G.push(n),de[n]=de[n]||[],B({op:"plot",spec:n}),l("plotIn").value=""};function Us(){const e=l("cvPlot"),s=Ue(e),t=e.getContext("2d");t.setTransform(s,0,0,s,0,0);const o=e.width/s,n=e.height/s;t.fillStyle="#10162B",t.fillRect(0,0,o,n);const r=G.map(f=>[f,de[f]||[]]).filter(([,f])=>f.length);if(t.fillStyle="#8E9AC2",t.font="12px ui-monospace, monospace",!r.length){t.fillText(R?"بيجمّع…":"شغّل المحاكاة ▶",20,30);return}const a=r.flatMap(([,f])=>f),i=Math.max(...a.map(f=>f[0])),m=i-20;let p=Math.min(...a.map(f=>f[1])),k=Math.max(...a.map(f=>f[1]));k-p<1e-6&&(k+=.5,p-=.5);const A=f=>50+(f-m)/20*(o-70),d=f=>n-30-(f-p)/(k-p)*(n-50);t.strokeStyle="#26304F",t.beginPath();for(let f=0;f<=4;f++){const y=p+(k-p)*f/4;t.moveTo(50,d(y)),t.lineTo(o-20,d(y)),t.fillText(y.toFixed(2),4,d(y)+4)}t.stroke(),r.forEach(([f,y],v)=>{t.strokeStyle=ge[v%ge.length],t.lineWidth=2,t.beginPath(),y.filter(N=>N[0]>=m).forEach(([N,z],ie)=>ie?t.lineTo(A(N),d(z)):t.moveTo(A(N),d(z))),t.stroke(),t.fillStyle=ge[v%ge.length],t.fillText(f.replace(".","/").split(".").join("/"),60,20+v*16)}),t.fillStyle="#8E9AC2",t.fillText("t (s) · آخر 20 ثانية",o-160,n-8)}function Js(e){const s=l("camTopic"),t=s.value;s.dataset.l!==e.join()&&(s.dataset.l=e.join(),s.innerHTML=e.map(o=>`<option${o===t?" selected":""}>${o}</option>`).join("")||"<option>/camera/image_raw</option>")}l("camTopic").onchange=()=>B({op:"image",topic:l("camTopic").value});function Qs(e){if(T!=="cam")return;const s=l("cvCam"),t=atob(e.data),o=e.w*e.h,n=new Uint8ClampedArray(o*4),r=e.enc==="mono8"?1:3;for(let a=0;a<o;a++){const i=t.charCodeAt(a*r),m=r===3?t.charCodeAt(a*r+1):i,p=r===3?t.charCodeAt(a*r+2):i;n.set(e.enc==="bgr8"?[p,m,i,255]:[i,m,p,255],a*4)}s.width=e.w,s.height=e.h,s.getContext("2d").putImageData(new ImageData(n,e.w,e.h),0,0),l("camInfo").textContent=`${e.w}×${e.h} ${e.enc}`}document.querySelectorAll(".vtabs [role=tab]").forEach(e=>e.onclick=()=>{T=e.dataset.v,document.querySelectorAll(".vtabs [role=tab]").forEach(s=>s.setAttribute("aria-selected",s===e)),l("cvWorld").hidden=!(T==="world"&&!D),l("three").hidden=!(T==="world"&&D),l("cvRviz").hidden=T!=="rviz",l("graphBox").hidden=T!=="graph",l("plotBox").hidden=T!=="plot",l("camBox").hidden=T!=="cam",B({op:"image",topic:T==="cam"?l("camTopic").value||"/camera/image_raw":""}),l("rvizOpts").hidden=T!=="rviz",l("optWorld").hidden=T!=="world",l("edTools").hidden=!(T==="world"&&$),l("hud").hidden=T==="graph"||T==="plot"||T==="cam",T==="graph"&&es()});const _s={w:[.2,0],x:[-.2,0],a:[0,1.2],d:[0,-1.2],s:[0,0]};let rs=null;function Ie(e){if(!R){P("شغّل المحاكاة الأول ▶");return}const[s,t]=_s[e];B({op:"key",v:s,w:t})}document.querySelectorAll(".teleop button").forEach(e=>{e.onpointerdown=()=>{Ie(e.dataset.k),rs=setInterval(()=>Ie(e.dataset.k),100)},e.onpointerup=e.onpointerleave=()=>{clearInterval(rs)}});l("vbody").addEventListener("keydown",e=>{const s={ArrowUp:"w",ArrowDown:"x",ArrowLeft:"a",ArrowRight:"d"," ":"s"}[e.key]||e.key.toLowerCase();_s[s]&&(Ie(s),e.preventDefault())});let M="wall",S=null,pe=null;const Zs=[["wall","🧱 حيطة"],["box","📦 صندوق"],["cyl","⚪ عمود"],["ball","🟠 كورة"],["line","➖ خط أسود"],["start","🤖 البداية"],["goal","🎯 هدف"],["erase","🧽 امسح"]];function ve(){l("edTools").innerHTML=`<div class="row">${Zs.map(([e,s])=>`<button class="sb${M===e?" on":""}" data-t="${e}">${s}</button>`).join("")}</div>
  <div class="row">العرض <input id="edW" type="number" step="0.5" min="2" max="30" value="${c.size[0]}"> الطول <input id="edH" type="number" step="0.5" min="2" max="30" value="${c.size[1]}"> م</div>
  <div class="row"><button class="sb" id="edSave">💾 احفظ</button><button class="sb" id="edExport">⬇ JSON</button><label class="sb">⬆ JSON<input type="file" id="edImport" accept=".json" hidden></label><button class="sb" id="edClear">🗑 فاضي</button></div>
  <small>اسحب عشان ترسم حيطة أو صندوق، ودوس للعمود والكورة. الخط الأسود: دوس نقطة نقطة، ودبل كليك يخلّصه. كل حاجة على شبكة 5 سم.</small>`,l("edTools").querySelectorAll("[data-t]").forEach(e=>e.onclick=()=>{M=e.dataset.t,pe=null,ve()}),l("edW").onchange=l("edH").onchange=()=>{const e=+l("edW").value,s=+l("edH").value;c.walls=c.walls.filter(t=>!gs(t)),c.size=[e,s],c.walls.unshift(...V(e,s)),ae()},l("edSave").onclick=async()=>{const e=await as("اسم العالم",c.name.startsWith("⭐")?c.name:"عالمي");if(e){c.name=e,Te[e]=structuredClone(c);try{localStorage.setItem("robosim-worlds",JSON.stringify(Te))}catch{}re="my:"+e,ms(),P("💾 اتحفظ")}},l("edExport").onclick=()=>{const e=document.createElement("a");e.href=URL.createObjectURL(new Blob([JSON.stringify(c,null,1)],{type:"application/json"})),e.download=(c.name||"world")+".robosim.json",e.click()},l("edImport").onchange=async e=>{try{const s=JSON.parse(await e.target.files[0].text());if(!s.size||!s.walls)throw 0;c=s,ae(),ve(),P("⬆ اتحمّل")}catch{P("الملف ده مش عالم روبو سيم")}},l("edClear").onclick=()=>{c={name:"عالم جديد",size:c.size,walls:V(...c.size),boxes:[],cylinders:[],balls:[],lines:[],start:[.5,.5,0]},ve()}}const gs=([e,s,t,o])=>{const[n,r]=c.size;return s===0&&o===0||s===r&&o===r||e===0&&t===0||e===n&&t===n};l("editBtn").onclick=()=>{if(R){P("وقّف المحاكاة الأول عشان تعدّل العالم");return}$=!$,l("editBtn").classList.toggle("on",$),l("edTools").hidden=!$,$&&(x=null,ne=[],re.startsWith("my:")||(c.name=c.name+" (نسخة)"),ve())};const ns=e=>Math.round(e*20)/20;function ys(e){const s=X.getBoundingClientRect();return[ns((e.clientX-s.left-Oe)/g),ns((s.height-Le-(e.clientY-s.top))/g)]}X.addEventListener("pointerdown",e=>{if(!$)return;const[s,t]=ys(e);M==="wall"||M==="box"||M==="start"?S=[s,t,s,t]:M==="cyl"?c.cylinders.push([s,t,.15]):M==="ball"?c.balls.push([s,t,.05,"#FF8A1F"]):M==="goal"?c.goal=[s,t]:M==="line"?pe?pe.push([s,t]):(pe=[[s,t]],c.lines.push(pe)):M==="erase"&&et(s,t)});X.addEventListener("dblclick",()=>{pe=null});X.addEventListener("pointermove",e=>{if(S){const[s,t]=ys(e);S[2]=s,S[3]=t}});X.addEventListener("pointerup",()=>{if(!S)return;const[e,s,t,o]=S;S=null,M==="wall"&&Math.hypot(t-e,o-s)>.04?c.walls.push([e,s,t,o]):M==="box"&&Math.abs(t-e)>.04&&Math.abs(o-s)>.04?c.boxes.push([Math.min(e,t),Math.min(s,o),Math.abs(t-e),Math.abs(o-s)]):M==="start"&&(c.start=[e,s,Math.hypot(t-e,o-s)>.04?Math.atan2(o-s,t-e):c.start[2]])});function et(e,s){const t=(o,n,r,a)=>{const i=r-o,m=a-n,p=i*i+m*m||1e-9,k=Math.max(0,Math.min(1,((e-o)*i+(s-n)*m)/p));return Math.hypot(e-o-k*i,s-n-k*m)<.1};c.walls=c.walls.filter(o=>gs(o)||!t(...o)),c.boxes=c.boxes.filter(([o,n,r,a])=>!(e>o&&e<o+r&&s>n&&s<n+a)),c.cylinders=c.cylinders.filter(([o,n,r])=>Math.hypot(e-o,s-n)>r+.05),c.balls=c.balls.filter(([o,n])=>Math.hypot(e-o,s-n)>.12),c.lines=c.lines.filter(o=>!o.some(([n,r],a)=>a&&t(o[a-1][0],o[a-1][1],n,r)))}function st(e){S&&M==="wall"&&(e.strokeStyle="#7B5CFF",e.lineWidth=4,e.beginPath(),e.moveTo(u(S[0]),h(S[1])),e.lineTo(u(S[2]),h(S[3])),e.stroke()),S&&M==="box"&&(e.fillStyle="rgba(123,92,255,.4)",e.fillRect(u(Math.min(S[0],S[2])),h(Math.max(S[1],S[3])),Math.abs(S[2]-S[0])*g,Math.abs(S[3]-S[1])*g))}ae();Je();const Fe=(e,s,t)=>Math.hypot(e[0]-s[0],e[1]-s[1])<=t,me={maze:{world:"maze",icon:"🌀",name:"اخرج من المتاهة",desc:"وصّل الروبوت للدايرة الخضرا في الركن، بالكود أو بالأسهم. الأسرع والأقل خبط أحسن.",steps:[[5.3,5.3,.35]]},corridor:{world:"corridor",icon:"🐍",name:"آخر الممر",desc:"الممر بيلف 3 مرات. وصّل لآخره فوق على الشمال. جرّب «تتبّع الحيطة».",steps:[[6.9,1.85,.5],[.9,3.15,.5],[.8,4.4,.4]]},patrol:{world:"warehouse",icon:"📦",name:"دورية المخزن",desc:"روح للركن البعيد فوق على اليمين، وبعدين نص المخزن، وارجع لمكان البداية.",steps:[[9.3,7.2,.45],[4.75,2.9,.45],[.6,.6,.4]]},ball:{world:"arena",icon:"🟠",name:"المس الكورة",desc:"الكورة البرتقاني في الملعب: لاقيها بالليزر ووصل لها من غير ما تخبط في العواميد.",ball:!0},lap:{world:"line",icon:"🏁",name:"لفة على الخط",desc:"لفة كاملة على الخط الأسود: الكورنر اليمين، والشمال، وترجع للبداية.",steps:[[5.6,2,.35],[.4,2,.35],[1.6,1,.35]]},park:{world:"empty",icon:"🅿️",name:"اركن مظبوط",desc:"اقف عند النقطة (4, 4) وإنت باصص لفوق (90°)، وفضل واقف ثانية.",park:[4,4,Math.PI/2]}};let F=null,w=null,Z={};try{Z=JSON.parse(localStorage.getItem("robo-sim-best")||"{}")}catch{}function Ee(){let e=l("chBar");if(e||(e=document.createElement("div"),e.id="chBar",e.className="chBar",e.setAttribute("role","status"),l("vbody").appendChild(e)),!F){e.hidden=!0;return}const s=me[F],t=w||{};e.hidden=!1;const o=s.steps?s.steps.length:1,n=t.k||0,r=Z[F];e.innerHTML="<b>"+s.icon+" "+s.name+"</b> · "+(t.done?"✅ خلص في "+t.done.toFixed(1)+" ث"+(t.bumps?" · "+t.bumps+" خبطة":" · من غير خبط ⭐"):R?(s.steps?"نقطة "+Math.min(n+1,o)+" من "+o:"شغّال")+" · "+(t.t||0).toFixed(1)+" ث"+(t.bumps?" · 💥 "+t.bumps:""):"دوس ▶ شغّل")+(r?" <small>· أحسن وقت: "+r.t.toFixed(1)+" ث</small>":"")+' <button type="button" class="sb" id="chX" aria-label="اقفل التحدي">✕</button>',l("chX").onclick=()=>{F=null,Ee()}}function tt(){w=F?{t0:null,k:0,bumps:0,wasBump:!1,still:0}:null,Ee()}function ot(e){if(!F||!w||w.done||!e.truth)return;const s=me[F];w.t0==null&&(w.t0=e.t),w.t=e.t-w.t0,e.bump&&!w.wasBump&&w.bumps++,w.wasBump=!!e.bump;let t=!1;if(s.steps){const o=s.steps[w.k];o&&Fe(e.truth,o,o[2])&&(w.k++,w.k<s.steps.length&&P("✓ نقطة "+w.k)),t=w.k>=s.steps.length}else if(s.ball)t=(e.balls||[]).some(o=>Fe(e.truth,o,.24));else if(s.park){const[o,n,r]=s.park,a=Math.abs(Math.atan2(Math.sin(e.truth[2]-r),Math.cos(e.truth[2]-r)));Fe(e.truth,[o,n],.15)&&a<.26&&Math.abs(e.v)<.02&&Math.abs(e.w)<.05?(w.still=w.still||e.t,t=e.t-w.still>=1):w.still=0}if(t){w.done=w.t;const o=Z[F];if(!o||w.t<o.t){Z[F]={t:w.t,bumps:w.bumps};try{localStorage.setItem("robo-sim-best",JSON.stringify(Z))}catch{}}P("🏆 "+s.name+": "+w.t.toFixed(1)+" ثانية"+(w.bumps?"":" من غير خبط ⭐"))}Ee()}function lt(){const e=document.createElement("dialog");e.className="exDlg",e.innerHTML='<div class="exHead"><h2>🎯 تحديات</h2><span class="grow"></span><button class="sb" data-x aria-label="اقفل">✕</button></div><p class="sub">اختار تحدي: العالم بيتغيّر، والوقت بيبدأ أول ما تدوس ▶. سوق بالأسهم أو اكتب node تعمله لوحدها.</p><div class="exGrid">'+Object.entries(me).map(([s,t])=>'<button class="exCard" data-k="'+s+'"><b>'+t.icon+" "+t.name+"</b><span>"+t.desc+"</span>"+(Z[s]?"<small>🏆 "+Z[s].t.toFixed(1)+" ث"+(Z[s].bumps?"":" ⭐")+"</small>":"")+"</button>").join("")+"</div>",document.body.appendChild(e),e.showModal(),e.onclick=s=>{const t=s.target.closest("[data-k]");if(s.target.closest("[data-x]")||s.target===e){e.close(),e.remove();return}if(t){if(R){P("وقّف المحاكاة الأول ■");return}F=t.dataset.k,$e(me[F].world),w=null,Ee(),e.close(),e.remove(),P(me[F].icon+" "+me[F].name+": دوس ▶ شغّل")}}}{const e=document.createElement("button");e.className="sb exBtn",e.id="chBtn",e.textContent="🎯 تحديات",e.title="تحديات بتتصحّح لوحدها",l("exBtn").after(e),e.onclick=lt}let Y=!1,C=null,U=null;{const e=document.createElement("button");e.className="sb",e.id="goalBtn",e.textContent="📍 2D Goal Pose",e.title="زي RViz: دوس على مكان واسحب للاتجاه، فيتبعت هدف على /goal_pose",e.onclick=()=>{Y=!Y,e.classList.toggle("on",Y),j.style.cursor=Y?"crosshair":"",Y&&P("دوس على المكان واسحب للاتجاه")},(document.querySelector(".vtabs")||l("vbody")).appendChild(e)}const ss=e=>{const s=j.getBoundingClientRect();return[(e.clientX-s.left-Oe)/g,(s.height-Le-(e.clientY-s.top))/g]};j.addEventListener("pointerdown",e=>{Y&&(C=ss(e),j.setPointerCapture(e.pointerId))});j.addEventListener("pointermove",e=>{if(!Y||!C)return;const s=ss(e);U=[C[0],C[1],Math.atan2(s[1]-C[1],s[0]-C[0])]});j.addEventListener("pointerup",e=>{if(!Y||!C)return;const s=ss(e),t=Math.hypot(s[0]-C[0],s[1]-C[1])>.05?Math.atan2(s[1]-C[1],s[0]-C[0]):0;if(U=[C[0],C[1],t],C=null,!R){P("شغّل المحاكاة الأول ▶");return}B({op:"goal",x:+U[0].toFixed(3),y:+U[1].toFixed(3),th:+t.toFixed(3),frame:O.fixed==="world"?"map":O.fixed}),Q("# rviz2 → /goal_pose ("+U[0].toFixed(2)+", "+U[1].toFixed(2)+", "+(t*180/Math.PI).toFixed(0)+`°)
`),P("📍 اتبعت على /goal_pose")});const rt=Qe;Qe=function(){if(rt(),!U)return;const e=j.getContext("2d"),[s,t,o]=U,n=.45;e.strokeStyle="#3DDC84",e.fillStyle="#3DDC84",e.lineWidth=4,e.beginPath(),e.moveTo(u(s),h(t)),e.lineTo(u(s+n*Math.cos(o)),h(t+n*Math.sin(o))),e.stroke(),e.beginPath(),e.arc(u(s),h(t),5,0,7),e.fill()};function nt(){b[L]=Se.get(),le();const e="robo_sim_nodes",s=Object.keys(b).filter(r=>/\.py$/.test(r)).map(r=>[r,r.replace(/\.py$/,"").replace(/[^A-Za-z0-9_]/g,"_")]);if(!s.length){P("مفيش ملفات بايثون");return}const t={},o="ros2_ws/src/"+e+"/";t[o+"package.xml"]=`<?xml version="1.0"?>
<package format="3">
  <name>${e}</name>
  <version>0.1.0</version>
  <description>Nodes made in Robo Sim (Robo Egypt)</description>
  <maintainer email="you@example.com">you</maintainer>
  <license>MIT</license>
  <exec_depend>rclpy</exec_depend>
  <exec_depend>geometry_msgs</exec_depend>
  <exec_depend>sensor_msgs</exec_depend>
  <exec_depend>nav_msgs</exec_depend>
  <exec_depend>std_msgs</exec_depend>
  <exec_depend>visualization_msgs</exec_depend>
  <exec_depend>tf2_ros</exec_depend>
  <exec_depend>python3-numpy</exec_depend>
  <export><build_type>ament_python</build_type></export>
</package>
`,t[o+"setup.py"]=`from setuptools import setup
from glob import glob

package_name = '${e}'
setup(
    name=package_name, version='0.1.0', packages=[package_name],
    data_files=[('share/ament_index/resource_index/packages', ['resource/' + package_name]),
                ('share/' + package_name, ['package.xml']),
                ('share/' + package_name + '/launch', glob('launch/*.launch.py'))],
    install_requires=['setuptools'], zip_safe=True,
    entry_points={'console_scripts': [
${s.map(([,r])=>`        '${r} = ${e}.${r}:main',`).join(`
`)}
    ]},
)
`,t[o+"setup.cfg"]=`[develop]
script_dir=$base/lib/${e}
[install]
install_scripts=$base/lib/${e}
`,t[o+"resource/"+e]="",t[o+e+"/__init__.py"]="";for(const[r,a]of s)t[o+e+"/"+a+".py"]=`# ${r} — from Robo Sim. \`ros2 run ${e} ${a}\` runs this file.

def main():
    import runpy
    runpy.run_path(__file__[:-3] + '_node.py', run_name='__main__')
`,t[o+e+"/"+a+"_node.py"]=b[r];t[o+"launch/all.launch.py"]=`from launch import LaunchDescription
from launch_ros.actions import Node


def generate_launch_description():
    return LaunchDescription([
${s.map(([,r])=>`        Node(package='${e}', executable='${r}', output='screen'),`).join(`
`)}
    ])
`,t["ros2_ws/README.md"]=`# Robo Sim → ROS 2

Your nodes from Robo Sim, as a ROS 2 Python package (\`${e}\`). They use the same topics as a TurtleBot3:
/cmd_vel, /scan, /odom, /imu, /tf.

## Run (Ubuntu + ROS 2 Humble or Jazzy)
\`\`\`bash
cd ros2_ws
colcon build
source install/setup.bash
ros2 launch ${e} all.launch.py        # every node
${s.map(([,r])=>`ros2 run ${e} ${r}`).join(`
`)}
\`\`\`

## With a simulated TurtleBot3 in Gazebo
\`\`\`bash
sudo apt install ros-$ROS_DISTRO-turtlebot3-gazebo
export TURTLEBOT3_MODEL=burger
ros2 launch turtlebot3_gazebo turtlebot3_world.launch.py
\`\`\`
Then, in another terminal, \`ros2 launch ${e} all.launch.py\`.

Notes: Robo Sim topics that a real robot doesn't have (/ground_truth/odom, /line_sensors, /sim/set_pose) need a replacement.
Made with Robo Sim — roboegypt.com/lab/sim
`;const n=document.createElement("a");n.href=URL.createObjectURL(new Blob([qs(t)],{type:"application/zip"})),n.download="ros2_ws_"+e+".zip",document.body.appendChild(n),n.click(),setTimeout(()=>{URL.revokeObjectURL(n.href),n.remove()},2e3),P("📦 نزل الـ ROS 2 package: اقرا README.md")}{const e=document.createElement("button");e.className="sb",e.id="pkgBtn",e.textContent="📦 ROS 2 package",e.title="نزّل الملفات كـ ROS 2 package تشغّله على Ubuntu أو روبوت حقيقي",l("chBtn").after(e),e.onclick=nt}window.__sim={send:B,get CHK(){return F},get chS(){return w}};
